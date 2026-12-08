# Road Ready

An accessible car and truck driving game you play by ear. Made for Sona
with the Linda screen reader, and for Android with TalkBack. It also runs
on iPhone and iPad with VoiceOver, as a web app.

Start with no license. Take lessons at the driving school, pass the
written test and the road test, and earn your driver's license. Test drive
and buy a car, do delivery jobs, then earn your CDL and haul freight for
Uncle Ray. Buy your own truck and finish the story so far.

## What's in the game

- A story in seven chapters, from the bus station to Uncle Ray's offer.
- 22 achievements, from "Behind the Wheel" to "To Be Continued".
- Driving school: a guided first lesson, a written test on the rules of
  the road, and a road test. Then CDL training: the pre-trip inspection,
  the CDL written test and a truck road test.
- Four cars and four trucks to buy with money you earn. Every vehicle
  must be test driven before you can buy it.
- Delivery jobs in your car, and freight hauls in Ray's company truck or
  your own. Pay goes up with your driving score.
- Real driving controls: get in and out, buckle your seat belt, start and
  stop the engine, shift between Park, Reverse and Drive, gas and brake
  in steps, steering, turn signals and the horn.
- Stop signs, traffic lights that change, crosswalks, turns, curves,
  school zones, slow vehicles, highways and weigh stations.
- Sound: engine sounds that rise and shift with speed, road noise, a
  rumble strip on the side you are drifting to, doors, seat belt, horns,
  air brakes, the turn signal and more. All 26 sounds were made for the
  game with sox (tools/make-sounds.sh) and are free to share.
- Settings: lock the screen to portrait or landscape (Android), volume,
  engine volume, assisted or normal steering, short or full hints,
  vibration, and the game's own voice for playing without a screen reader.
- Apartment, Job, Bank & In-Game Phones: rent your Cedar Falls apartment ($350)
  with front door lock/unlock, apply and get hired at a job, open your bank
  account (strictly unlocked only after renting an apartment and getting a job),
  and buy flip phones or smartphones to call, text, and use mobile banking
  with 41 CC0/Public Domain sound effects (`web/sounds/SOURCES.md`).

## Playing

**Sona.** Run `sona/install-local.sh`. Road Ready appears in the menu
under Games. It opens in its own Firefox window. The saved game is kept in
`~/.local/share/road-ready/save.json`.

**Android.** Install `RoadReady.apk` from the Releases page. Android 8 or
newer.

**iPhone and iPad.** Open https://jhdrummer3.github.io/road-ready/ in
Safari, then Share, Add to Home Screen. It works offline after the first
visit. Apple doesn't let web games lock the screen direction; use the
rotation lock in Control Center. Turn off silent mode to hear the sounds.

## Keys on a computer

Up arrow gas, Down arrow brake, X full stop, Left and Right arrows steer,
Z left signal, C right signal, G get in or out, U seat belt, E engine,
P park, R reverse, D drive, H horn, S status, N what's next, A repeat,
Escape pause.

## Layout

- `web/` the game itself: plain HTML, CSS and JavaScript. No build step.
- `sona/` the Sona launcher, menu entry, a local install script, and a
  Nix package for adding the game to Sona later.
- `android/` the Android app, a small WebView wrapper. Build with
  `cd android && nix-shell sdk.nix --run ./build.sh`.
- `tools/` makes the sounds and the icons.
- `tests/` plays the whole story in hidden Firefox, Chrome and Safari
  engines (`tests/run.sh`), and taps through the Android app on a virtual
  phone (`tests/android_smoke.py`).

## License

GPL-3.0-or-later. The sounds are CC0.
