#!/usr/bin/env python3
# Tap through Road Ready on the virtual Android phone (emulator-5554 only,
# never a real phone) and check what TalkBack would find on each screen.
# Run inside: cd android && nix-shell emu.nix --run "python3 ../tests/android_smoke.py"
import re, subprocess, sys, time

ADB = ["adb", "-s", "emulator-5554"]
problems = []


def adb(*a):
    return subprocess.run(ADB + list(a), capture_output=True, text=True).stdout


def screen():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    xml = adb("shell", "cat", "/sdcard/ui.xml")
    nodes = []
    for m in re.finditer(r'<node [^>]*>', xml):
        n = m.group(0)
        get = lambda k: (re.search(' ' + k + '="([^"]*)"', n) or [None, ""])[1]
        text, desc, cls = get("text"), get("content-desc"), get("class").split(".")[-1]
        bm = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
        if not bm:
            continue
        b = [int(x) for x in bm.groups()]
        nodes.append((cls, (text or desc).replace("&apos;", "'").replace("&quot;", '"').replace("&amp;", "&"), b))
    return nodes


def wait_for(text, timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        nodes = screen()
        if any(t.startswith(text) for _, t, _ in nodes):
            return nodes
        time.sleep(0.7)
    problems.append("Never saw: " + text)
    return screen()


def tap(text):
    for _ in range(3):
        nodes = screen()
        for cls, t, b in nodes:
            if cls == "Button" and t == text and b[2] > b[0] and b[3] > b[1]:
                adb("shell", "input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
                time.sleep(1.2)
                return True
        adb("shell", "input", "swipe", "500", "1500", "500", "600", "300")
        time.sleep(0.8)
    problems.append("No button named: " + text)
    return False


def rotation():
    out = adb("shell", "dumpsys", "window", "displays")
    m = re.search(r"mCurrentRotation=(\S+)", out) or re.search(r"rotation=(\d)", out)
    return m.group(1) if m else "?"


adb("shell", "pm", "clear", "io.github.jhdrummer3.roadready")
adb("logcat", "-c")
adb("shell", "am", "start", "-n", "io.github.jhdrummer3.roadready/.MainActivity")
nodes = wait_for("New game", 20)
print("Title screen:", [t for c, t, _ in nodes if c == "Button"])
tap("New game")
wait_for("Chapter 1: New in Town")
tap("Continue")
nodes = wait_for("Cedar Falls")
print("Town buttons:", [t for c, t, _ in nodes if c == "Button"])
heads = [t for c, t, _ in nodes if t in ("Places", "Game")]
print("Headings seen:", heads)

# The Back button goes back a screen instead of closing the app.
adb("shell", "input", "keyevent", "KEYCODE_BACK")
wait_for("Continue your game")
print("Back on the town screen went to the title: ok")
tap("Continue your game")
wait_for("Cedar Falls")

# Driving school, then the first lesson's controls.
tap("Driving school")
wait_for("Sign up for $290")
tap("Sign up for $290")
tap("Lesson 1: Car basics")
nodes = wait_for("Gas")
names = [t for c, t, _ in nodes if c == "Button"]
print("Driving controls:", names)
for want in ("Gas", "Brake", "Steer left", "Steer right", "Get in", "Status", "Pause"):
    if want not in names:
        problems.append("Driving control missing for TalkBack: " + want)
tap("Get in")
tap("Buckle seat belt")
tap("Start engine")
nodes = screen()
names = [t for c, t, _ in nodes if c == "Button"]
if "Turn off engine" not in names:
    problems.append("Engine button did not change to Turn off engine: %s" % names)
else:
    print("Got in, buckled up and started the engine: ok")
adb("shell", "input", "keyevent", "KEYCODE_BACK")
wait_for("Paused")
tap("Stop this drive")
wait_for("Lesson stopped")

# Orientation lock from Settings.
adb("shell", "input", "keyevent", "KEYCODE_BACK")
wait_for("Cedar Falls")
tap("Settings")
wait_for("Turn with the device")
before = rotation()
nodes = screen()
for cls, t, b in nodes:
    if t.startswith("Landscape") and b[3] > b[1]:
        adb("shell", "input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
time.sleep(3)
after = rotation()
print("Rotation before %s, after choosing landscape %s" % (before, after))
if after in ("0", "ROTATION_0"):
    problems.append("Landscape did not turn the screen")
req = adb("shell", "dumpsys", "activity", "activities")
print("Requested orientation:", re.findall(r"mRequestedOrientation=\S+|requestedOrientation=\S+", req)[:1])

log = adb("logcat", "-d")
errs = [l for l in log.splitlines() if "CONSOLE" in l and ("Error" in l or "error" in l or "Uncaught" in l)]
crash = [l for l in log.splitlines() if "FATAL EXCEPTION" in l]
for l in errs + crash:
    problems.append("Log: " + l[-200:])
print()
print("PROBLEMS:\n - " + "\n - ".join(problems) if problems else "ANDROID CHECKS PASSED")
sys.exit(1 if problems else 0)
