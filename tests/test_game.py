#!/usr/bin/env python3
# Play Road Ready from start to finish in hidden browsers, through the
# Sona launcher's own server. Nothing appears on screen.
# Run: tests/run.sh   (or: python3 tests/test_game.py firefox chromium webkit)
import json, os, re, socket, subprocess, sys, tempfile, time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 47615
URL = "http://127.0.0.1:%d/" % PORT
problems = []


def note(text):
    print(text, flush=True)


def start_server(tmp):
    # A stand-in for Firefox, so the launcher just serves the game.
    fake = os.path.join(tmp, "bin")
    os.makedirs(fake)
    with open(os.path.join(fake, "firefox"), "w") as f:
        f.write("#!/bin/sh\nexec sleep 3600\n")
    os.chmod(os.path.join(fake, "firefox"), 0o755)
    env = dict(os.environ, PATH=fake + ":" + os.environ["PATH"], XDG_DATA_HOME=os.path.join(tmp, "data"),
               ROAD_READY_WEB=os.path.join(ROOT, "web"))
    proc = subprocess.Popen([sys.executable, os.path.join(ROOT, "sona", "road-ready")], env=env)
    for _ in range(50):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", PORT)) == 0:
                return proc
        time.sleep(0.1)
    raise SystemExit("The launcher's server did not start")


class Game:
    def __init__(self, page, name):
        self.p, self.name = page, name

    def heading(self, text, timeout=8000):
        h = self.p.locator("h1")
        try:
            self.p.wait_for_function("t => document.querySelector('h1') && document.querySelector('h1').textContent.startsWith(t)",
                                     arg=text, timeout=timeout)
        except Exception:
            raise AssertionError("%s: expected screen '%s' but got '%s'" % (self.name, text, h.text_content()))
        self.p.wait_for_timeout(80)
        focus = self.p.evaluate("document.activeElement && document.activeElement.tagName")
        if focus != "H1":
            problems.append("%s: focus was on %s, not the heading, on '%s'" % (self.name, focus, text))
        self.check_names()

    def check_names(self):
        bad = self.p.evaluate("""() => {
          const out = [];
          document.querySelectorAll('button, input').forEach(el => {
            const name = el.tagName === 'BUTTON' ? el.textContent.trim() :
              (el.labels && el.labels[0] ? el.labels[0].textContent.trim() : el.getAttribute('aria-label'));
            if (!name) out.push(el.outerHTML.slice(0, 80));
          });
          const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
          ids.filter((x, i) => ids.indexOf(x) !== i).forEach(x => out.push('duplicate id ' + x));
          return out;
        }""")
        for b in bad:
            problems.append("%s: unnamed control or duplicate id: %s" % (self.name, b))

    def click(self, name):
        try:
            self.p.get_by_role("button", name=name, exact=True).first.click(timeout=8000)
        except Exception:
            raise AssertionError("%s: no button '%s' on screen '%s'" % (self.name, name, self.p.locator("h1").text_content()))

    def click_start(self, prefix):
        try:
            self.p.get_by_role("button", name=re.compile("^" + re.escape(prefix))).first.click(timeout=8000)
        except Exception:
            raise AssertionError("%s: no button starting '%s' on screen '%s'" % (self.name, prefix, self.p.locator("h1").text_content()))

    def is_blocked(self, name):
        return self.p.get_by_role("button", name=name, exact=True).first.get_attribute("aria-disabled") == "true"

    def state(self, expr):
        return self.p.evaluate("() => " + expr)

    def drive(self, title):
        self.heading(title)
        r = self.p.evaluate("botDrive()")
        note("   drove %s: score %s, %s seconds of game time%s" % (title, r["score"], r["t"],
             (", notes: " + " ".join(r["issues"])) if r["issues"] else ""))
        if not r["finished"]:
            raise AssertionError("%s: drive '%s' did not finish: %s" % (self.name, title, r))
        return r

    def quiz(self, title, count):
        for i in range(count):
            self.heading("%s: question %d" % (title, i + 1))
            self.p.evaluate("botAnswer(true)")
            self.heading("Correct")
            self.click("Next question" if i + 1 < count else "See your result")

    def money(self):
        return self.state("Save.state.money")


def play(browser_type, full):
    name = browser_type.name
    note("== %s" % name)
    urllib_delete()
    browser = browser_type.launch()
    page = browser.new_context().new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type in ("error", "warning") and errors.append(m.text))
    page.add_init_script(path=os.path.join(ROOT, "tests", "bot.js"))
    page.goto(URL)
    g = Game(page, name)
    g.heading("Road Ready")
    if g.state("Platform.name") != "sona":
        problems.append(name + ": the launcher's platform file was not used")
    g.click("New game")
    page.wait_for_timeout(1500)
    sounds = g.state("Object.keys(Sound.buffers).length")
    expected_sounds = g.state("Sound.names.length")
    note("   sounds loaded: %d of %d" % (sounds, expected_sounds))
    no_device = sounds != expected_sounds and page.evaluate("""Promise.race([
        Sound.ctx ? Sound.ctx.resume().then(() => false, () => true) : true,
        new Promise(ok => setTimeout(() => ok(false), 2000))])""")
    if no_device:
        # Hidden Safari engine on Linux has no sound card, so it never
        # finishes preparing sounds. Real iPhones and iPads do.
        note("   (this hidden browser has no sound device, so the sound check is skipped)")
    elif sounds != expected_sounds:
        problems.append("%s: only %d of %d sounds loaded" % (name, sounds, expected_sounds))
    g.heading("Chapter 1")
    g.click("Continue")
    g.heading("Cedar Falls")

    # Chapter 1: driver's license.
    g.click("Driving school")
    g.heading("Driving school")
    if not g.is_blocked("Sign up for $290") is False:
        pass
    g.click("Sign up for $290")
    g.heading("Driving school")
    if not g.is_blocked("Road test"):
        problems.append(name + ": road test was open before the lessons")
    g.click_start("Lesson 1")
    g.drive("Lesson 1")
    g.heading("Lesson 1 complete")
    for a in ("seat", "belt", "ignition", "lesson1"):
        if not g.state("Achievements.has('%s')" % a):
            problems.append("%s: achievement %s missing after lesson 1" % (name, a))
    g.click("Back to the driving school")
    g.heading("Driving school")
    g.click_start("Written test")
    g.quiz("Written test", 10)
    g.heading("You passed the written test")
    g.click("Back to the driving school")
    g.heading("Driving school")
    g.click("Road test")
    g.drive("Road test")
    g.heading("You passed!")
    note("   driver's license earned. Money %d" % g.money())
    if not full:
        return finish(browser, name, errors)

    # Chapter 2: test drive, then buy a car.
    g.click("Back to town")
    g.heading("Chapter 2")
    g.click("Continue")
    g.heading("Cedar Falls")
    g.click("Rosa's car lot")
    g.heading("Rosa's car lot")
    if not g.is_blocked("Buy the Rusty Hatchback"):
        problems.append(name + ": could buy a car before test driving it")
    g.click("Test drive the Rusty Hatchback")
    g.drive("Test drive")
    g.heading("Back at the lot")
    g.click("Buy the Rusty Hatchback")
    g.heading("You bought the Rusty Hatchback")
    note("   bought the hatchback. Money %d" % g.money())

    # Chapter 3: three delivery jobs.
    g.click("Back to town")
    g.heading("Chapter 3")
    g.click("Continue")
    g.heading("Cedar Falls")
    jobs = 0
    while jobs < 3 or g.money() < 1200:
        g.click("Job board")
        g.heading("Job board")
        g.click_start("Take this job")
        title = g.state("UI.drive.o.title")
        g.drive(title)
        g.heading("Job done")
        jobs += 1
        g.click("Back to town")
        if jobs > 8:
            raise AssertionError("Too many jobs needed for CDL school")
        if g.state("document.querySelector('h1').textContent").startswith("Chapter 4"):
            g.click("Continue")
        g.heading("Cedar Falls")
    note("   %d jobs done. Money %d" % (jobs, g.money()))

    # Chapter 4: CDL.
    g.click("Driving school")
    g.heading("Driving school")
    g.click("Sign up for $1,200")
    g.heading("Driving school")
    g.click_start("Pre-trip inspection")
    g.heading("Pre-trip inspection")
    g.click("Start the inspection")
    g.quiz("Pre-trip inspection", 6)
    g.heading("Inspection passed")
    g.click("Back to the driving school")
    g.click_start("CDL written test")
    g.quiz("CDL written test", 10)
    g.heading("You passed the CDL written test")
    g.click("Back to the driving school")
    g.click("Truck road test")
    g.drive("Truck road test")
    g.heading("You earned your CDL!")

    # Chapter 5: haul in Ray's truck, buy your own.
    g.click("Back to town")
    g.heading("Chapter 5")
    g.click("Continue")
    g.heading("Cedar Falls")
    note("   CDL earned, with Ray's bonus. Money %d" % g.money())
    hauls = 0
    while g.money() < 4500:
        g.click("Job board")
        g.heading("Job board")
        g.click_start("Take this job: Haul")
        if g.state("UI.drive.v.id") != "company":
            problems.append(name + ": first hauls should use Ray's company truck")
        g.drive(g.state("UI.drive.o.title"))
        g.heading("Job done")
        hauls += 1
        g.click("Back to town")
        g.heading("Cedar Falls")
        if hauls > 10:
            raise AssertionError("Too many hauls needed for a truck")
    note("   %d company hauls. Money %d" % (hauls, g.money()))
    g.click("Big Rig truck dealer")
    g.heading("Big Rig truck dealer")
    g.click("Test drive the Ray's Old Day Cab")
    g.drive("Test drive")
    g.heading("Back at the lot")
    g.click("Buy the Ray's Old Day Cab")
    g.heading("You bought")
    g.click("Back to town")
    g.heading("Chapter 6")
    g.click("Continue")
    g.heading("Cedar Falls")
    g.click("Job board")
    g.heading("Job board")
    g.click_start("Take this job: Haul")
    if g.state("UI.drive.v.id") != "daycab":
        problems.append(name + ": haul after buying should use your own truck")
    g.drive(g.state("UI.drive.o.title"))
    g.heading("Job done")
    g.click("Back to town")
    g.heading("The Story So Far")
    g.click("Continue")
    g.heading("Cedar Falls")
    got = g.state("Object.keys(Save.state.achievements)")
    note("   story finished. Achievements: %d. Miles driven: %.1f" % (len(got), g.state("Save.state.stats.miles")))
    if "story" not in got:
        problems.append(name + ": story achievement missing")

    # Keys on the driving screen, then pause and stop.
    g.click("Your garage")
    g.heading("Your garage")
    g.click("Go for a drive in the Rusty Hatchback")
    g.heading("Drive: Rusty Hatchback")
    for k in ("g", "u", "e", "ArrowDown", "d", "ArrowUp", "ArrowUp", "z"):
        page.keyboard.press(k)
    st = g.state("({inside: UI.drive.inside, belt: UI.drive.belt, engine: UI.drive.engine, gear: UI.drive.gear, gas: UI.drive.gas, signal: UI.drive.signal})")
    if st != {"inside": True, "belt": True, "engine": True, "gear": "D", "gas": 1, "signal": -1}:
        problems.append("%s: keys on the driving screen gave %s" % (name, st))
    page.wait_for_timeout(1500)
    if g.state("UI.drive.speed") <= 0:
        problems.append(name + ": the car did not move with gas pressed")
    page.keyboard.press("Escape")
    g.heading("Paused")
    g.click("Stop this drive")
    g.heading("Drive ended")
    g.click("Back to town")

    # Settings and achievements screens.
    g.heading("Cedar Falls")
    g.click("Cedar Falls Bank")
    g.heading("Cedar Falls Bank")
    g.click("Open bank account")
    if g.state("Save.state.bank.opened"):
        problems.append(name + ": bank account opened before renting apartment and getting a job")
    g.click("Back to town")
    g.heading("Cedar Falls")
    g.click("Your apartment")
    g.heading("Your apartment")
    g.click_start("Rent apartment for")
    g.heading("Your apartment")
    if not g.state("Save.state.apartment.rented"):
        problems.append(name + ": apartment did not mark rented")
    g.click("Back to town")
    g.heading("Cedar Falls")
    g.click("Cedar Falls Bank")
    g.heading("Cedar Falls Bank")
    g.click("Open bank account")
    if g.state("Save.state.bank.opened"):
        problems.append(name + ": bank account opened before getting a job")
    g.click("Back to town")
    g.heading("Cedar Falls")
    g.click("Employment office")
    g.heading("Employment office")
    g.click_start("Apply and get hired:")
    g.heading("Employment office")
    if not g.state("Save.state.employment.hired"):
        problems.append(name + ": employment did not mark hired")
    g.click("Back to town")
    g.heading("Cedar Falls")
    g.click("Cedar Falls Bank")
    g.heading("Cedar Falls Bank")
    g.click("Open bank account")
    g.heading("Cedar Falls Bank")
    if not g.state("Save.state.bank.opened"):
        problems.append(name + ": bank account did not open after apartment and job")
    g.click("Deposit $100 cash")
    g.heading("Cedar Falls Bank")
    g.click("Transfer $100 to savings")
    g.heading("Cedar Falls Bank")
    g.click("Back to town")
    g.heading("Cedar Falls")
    g.click("Phone shop and your phone")
    g.heading("Phone shop and your phone")
    g.click_start("Buy Cedar Falls Smartphone")
    g.heading("Phone shop and your phone")
    g.click_start("Call Uncle Ray")
    g.click_start("Text Uncle Ray")
    g.heading("Phone shop and your phone")
    g.click("Mobile banking app")
    g.click("Hang up call")
    g.click("Back to town")
    g.heading("Cedar Falls")

    g.click("Settings")
    g.heading("Settings")
    page.get_by_role("radio", name="Landscape, wide").check()
    page.get_by_role("radio", name="Normal: curves push harder, no lane assist").check()
    page.get_by_role("slider", name="Sound volume").fill("50")
    if g.state("Settings.get('steering')") != "normal" or g.state("Settings.get('volume')") != 50:
        problems.append(name + ": settings did not change")
    g.click("Done")
    g.click("Achievements")
    g.heading("Achievements")
    note("   " + page.locator("p").first.text_content())
    return finish(browser, name, errors)


def finish(browser, name, errors):
    browser.close()
    for e in errors:
        problems.append("%s: browser said: %s" % (name, e))


def urllib_delete():
    import urllib.request
    urllib.request.urlopen(urllib.request.Request(URL + "save", method="DELETE")).read()


def main():
    which = sys.argv[1:] or ["firefox", "chromium", "webkit"]
    tmp = tempfile.mkdtemp()
    server = start_server(tmp)
    try:
        with sync_playwright() as pw:
            for n in which:
                try:
                    play(getattr(pw, n), full=(n != "webkit"))
                except AssertionError as e:
                    problems.append(str(e))
                except Exception as e:  # noqa: BLE001
                    problems.append("%s: %s" % (n, str(e).splitlines()[0]))
        saved = os.path.join(tmp, "data", "road-ready", "save.json")
        if os.path.exists(saved):
            note("Save file on disk: chapter %s" % json.load(open(saved))["chapter"])
        else:
            problems.append("No save file was written to disk by the launcher")
    finally:
        server.terminate()
    note("")
    if problems:
        note("PROBLEMS:")
        for p in problems:
            note(" - " + p)
        sys.exit(1)
    note("ALL PASSED")


if __name__ == "__main__":
    main()
