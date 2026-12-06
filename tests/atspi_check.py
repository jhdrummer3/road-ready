#!/usr/bin/env python3
# Read Road Ready's accessibility tree through AT-SPI, the same way Linda
# does, while it runs in real Firefox through the Sona launcher. Presses
# buttons through AT-SPI too. Run by tests/atspi_check.sh on a hidden
# screen with a private accessibility bus.
import sys, time
import pyatspi

problems = []


def find_doc():
    for _ in range(60):
        desk = pyatspi.Registry.getDesktop(0)
        for app in desk:
            if app and app.name and "irefox" in app.name:
                docs = pyatspi.findAllDescendants(app, lambda a: a.getRoleName() == "document web")
                for d in docs:
                    if d.name.startswith("Road Ready") or "Road Ready" in d.name:
                        return d
        time.sleep(1)
    return None


def items(doc, role):
    return [a for a in pyatspi.findAllDescendants(doc, lambda a: a.getRoleName() == role)]


def press(doc, name):
    for b in items(doc, "push button") + items(doc, "button"):
        if b.name == name:
            act = b.queryAction()
            for i in range(act.nActions):
                if act.getName(i) in ("press", "click", "activate"):
                    act.doAction(i)
                    time.sleep(1.5)
                    return True
    problems.append("Linda could not find a button named: " + name)
    return False


def show(doc, title):
    heads = [h.name or text_of(h) for h in items(doc, "heading")]
    buttons = [b.name for b in items(doc, "push button") + items(doc, "button")]
    print("%s\n  headings: %s\n  buttons: %s" % (title, heads, buttons))
    return heads, buttons


def text_of(acc):
    try:
        t = acc.queryText()
        return t.getText(0, -1)
    except Exception:
        return ""


doc = find_doc()
if not doc:
    print("Firefox with Road Ready never appeared on the accessibility bus")
    sys.exit(1)
heads, buttons = show(doc, "Title screen")
if "New game" not in buttons:
    problems.append("No New game button on the title screen")
live = [a for a in pyatspi.findAllDescendants(doc, lambda a: "container-live" in dict(
    x.split(":", 1) for x in a.getAttributes() if ":" in x))]
print("  live regions Linda can follow:", len(live))
if len(live) < 3:
    problems.append("Expected 3 live regions, found %d" % len(live))

press(doc, "New game")
doc = find_doc()
heads, buttons = show(doc, "After New game")
press(doc, "Continue")
doc = find_doc()
show(doc, "Town")
press(doc, "Driving school")
doc = find_doc()
show(doc, "Driving school")
press(doc, "Sign up for $290")
doc = find_doc()
press(doc, "Lesson 1: Car basics")
doc = find_doc()
heads, buttons = show(doc, "Driving screen")
apps = [a for a in pyatspi.findAllDescendants(doc, lambda a: a.name == "Driving controls")]
print("  driving controls role:", [a.getRoleName() for a in apps])
if not apps:
    problems.append("The driving controls area is missing")
press(doc, "Get in")
time.sleep(1)
said = [text_of(a) for a in live]
doc = find_doc()
live = [a for a in pyatspi.findAllDescendants(doc, lambda a: "container-live" in dict(
    x.split(":", 1) for x in a.getAttributes() if ":" in x))]
said = [text_of(a) for a in live if text_of(a)]
print("  live region text after Get in:", said)
logged = [text_of(x) for x in items(doc, "list item")]
print("  recent messages list:", logged)
if not said:
    problems.append("Nothing reached the live regions after Get in")
if not any("get into" in s for s in logged):
    problems.append("The Get in message is not in the recent messages list")

print()
print("PROBLEMS:\n - " + "\n - ".join(problems) if problems else "LINDA (AT-SPI) CHECKS PASSED")
sys.exit(1 if problems else 0)
