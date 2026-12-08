// Road Ready: driving. Builds a route, runs the vehicle ten times a
// second, plays the engine and road sounds, and says what is happening.
"use strict";

const FT_PER_MILE = 5280;
const MPH_TO_FTS = 1.4667;

// ------------------------------------------------------------------ routes
// A route is a list of things along the road, each at a distance in feet.
function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
function rand(a, b) { return a + Math.random() * (b - a); }

// kind: "car" or "truck". miles: length. opts.types: which events to use.
function makeRoute(kind, miles, opts) {
  opts = opts || {};
  const length = Math.max(1500, Math.round(miles * FT_PER_MILE));
  const events = [];
  const highway = kind === "truck" && miles >= 3;
  let at = 500;
  let limit = opts.startLimit || 25;
  events.push({ at: 0, type: "limit", mph: limit, quiet: true });
  const town = opts.types || ["stop", "light", "turn", "curve", "crosswalk", "limit", "slowcar", "school"];
  let highwayDone = !highway;
  let streetsUsed = [];
  while (at < length - 900) {
    // Trucks going a long way spend the middle third on the highway.
    if (!highwayDone && at > length / 3) {
      events.push({ at, type: "limit", mph: 55, say: "You merge onto the highway." });
      at += 1800;
      events.push({ at, type: "limit", mph: 65 });
      at += rand(1500, 2500);
      events.push({ at, type: "curve", dir: pick([-1, 1]), len: 900, strength: 0.08, safe: 55 });
      at += rand(2000, 3000);
      if (Math.random() < 0.7) {
        events.push({ at, type: "stop", name: "weigh station",
          warn: "Weigh station ahead, open. Trucks must stop on the scale." });
        at += 900;
      }
      events.push({ at, type: "slowcar", speed: 50, len: 1800 });
      at += rand(2500, 3500);
      events.push({ at, type: "limit", mph: 45, say: "You leave the highway." });
      at += 1200;
      events.push({ at, type: "limit", mph: 35 });
      at += 800;
      highwayDone = true;
      continue;
    }
    const t = pick(town);
    const gap = rand(700, 1300) * (kind === "truck" ? 1.3 : 1);
    if (t === "stop") events.push({ at, type: "stop", name: "stop sign" });
    else if (t === "crosswalk") events.push({ at, type: "stop", name: "crosswalk",
      warn: "Crosswalk ahead. A person is waiting to cross. Stop and let them cross." });
    else if (t === "light") events.push({ at, type: "light" });
    else if (t === "turn") {
      let street = pick(RR_DATA.streets.filter(s => !streetsUsed.includes(s)));
      streetsUsed.push(street);
      limit = pick([25, 30, 35]);
      events.push({ at, type: "turn", dir: pick([-1, 1]), street, newLimit: limit });
    } else if (t === "curve") {
      const sharp = Math.random() < 0.4;
      events.push({ at, type: "curve", dir: pick([-1, 1]), len: sharp ? 500 : 700,
        strength: sharp ? 0.22 : 0.12, safe: sharp ? 20 : 30 });
      at += 300;
    } else if (t === "limit") {
      limit = pick([25, 30, 35, 40, 45].filter(x => x !== limit));
      events.push({ at, type: "limit", mph: limit });
    } else if (t === "slowcar") {
      events.push({ at, type: "slowcar", speed: Math.max(12, limit - 12), len: 1000 });
      at += 600;
    } else if (t === "school") {
      events.push({ at, type: "limit", mph: 20, say: "School zone. Children may be near the road." });
      at += 700;
      events.push({ at, type: "limit", mph: limit, say: "End of school zone." });
    }
    at += gap;
  }
  events.push({ at: length, type: "dest", label: opts.dest || "your destination" });
  events.sort((a, b) => a.at - b.at);
  return { length, events };
}

// A gentle practice route for the first lesson: a parking lot road.
function makeLessonRoute() {
  return { length: 2400, events: [
    { at: 0, type: "limit", mph: 25, quiet: true },
    { at: 1100, type: "curve", dir: -1, len: 500, strength: 0.1, safe: 25 },
    { at: 2400, type: "dest", label: "the orange cone at the end of the lot" },
  ] };
}

// The road tests always cover the same skills.
function makeRoadTestRoute(kind) {
  const truck = kind === "truck";
  const ev = [
    { at: 0, type: "limit", mph: 25, quiet: true },
    { at: 900, type: "stop", name: "stop sign" },
    { at: 1900, type: "turn", dir: 1, street: "Oak Street", newLimit: 30 },
    { at: 3000, type: "light", forceRed: true },
    { at: 4000, type: "limit", mph: 20, say: "School zone. Children may be near the road." },
    { at: 4800, type: "limit", mph: 30, say: "End of school zone." },
    { at: 5400, type: "curve", dir: 1, len: 600, strength: 0.12, safe: 30 },
    { at: 6600, type: "turn", dir: -1, street: "Main Street", newLimit: 30 },
    { at: 7500, type: "stop", name: "crosswalk", warn: "Crosswalk ahead. A person is waiting to cross. Stop and let them cross." },
  ];
  if (truck) ev.push({ at: 8600, type: "slowcar", speed: 20, len: 900 });
  const length = truck ? 10200 : 8800;
  ev.push({ at: length, type: "dest", label: "the driving school parking lot" });
  return { length, events: ev };
}

// ------------------------------------------------------------------- drive
// One drive from getting in to getting out.
// opts: vehicle, route, title, mode ("lesson", "test", "testdrive", "job",
// "free"), intro (text), onFinish(result).
class Drive {
  constructor(opts) {
    this.o = opts;
    this.v = opts.vehicle;
    this.truck = this.v.kind === "truck";
    this.route = opts.route;
    this.events = this.route.events.map(e => Object.assign({ done: false, said: 0 }, e));
    this.inside = false; this.belt = false; this.engine = false;
    this.walkX = -1; this.walkY = 0;
    this.gear = "P"; this.gas = 0; this.brake = 0; this.signal = 0;
    this.speed = 0; this.pos = 0; this.lane = 0; this.limit = 25;
    this.score = 100; this.issues = []; this.crashed = false;
    this.arrived = false; this.finished = false; this.paused = false;
    this.cool = {};            // message cooldowns
    this.overTime = 0;         // seconds over the speed limit
    this.stillTime = 0;        // seconds stopped
    this.curve = null; this.car = null;
    this.startedMiles = 0;
    this.tutorialStep = 0;
    this.loops = {};
    this.signalTimer = null; this.signalTick = 0;
    this.lastStatus = "";
  }

  // ---------------------------------------------------------------- setup
  start() {
    this.timer = setInterval(() => this.tick(0.1), 100);
    Platform.keepScreenOn(true);
    // Let the scene be set first, then the instructor speaks.
    if (this.o.tutorial) this.tutorialSay(1500);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.setSignal(0, true);
    Object.values(this.loops).forEach(l => l.stop());
    this.loops = {};
    Platform.keepScreenOn(false);
  }
  pause(on) {
    this.paused = on;
    if (on) {
      Object.values(this.loops).forEach(l => l.setVol(0));
      if (this.signalTimer) { clearInterval(this.signalTimer); this.signalTimer = null; }
    } else {
      if (this.signal) this.startSignalSound();
    }
  }

  // ------------------------------------------------------------- feedback
  say(text, urgent) { Speech.say(text, urgent); }
  // True at most once every few seconds for each key.
  ready(key, seconds) {
    const now = Date.now();
    if (this.cool[key] && now - this.cool[key] < seconds * 1000) return false;
    this.cool[key] = now;
    return true;
  }
  sayOnce(key, seconds, text, urgent) {
    if (!this.ready(key, seconds)) return false;
    this.say(text, urgent);
    return true;
  }
  penalty(points, why, sound) {
    this.score = Math.max(0, this.score - points);
    this.issues.push(why);
    if (sound !== false) Sound.play(sound || "warn");
    Platform.vibrate(200);
    this.say(why + (this.o.mode === "free" ? "" : " Minus " + points + " points."), true);
  }

  // ---------------------------------------------------------------- doors
  toggleInside() {
    if (this.finished) return;
    if (!this.inside) {
      Sound.play("door_open");
      setTimeout(() => Sound.play("door_close"), 700);
      this.inside = true;
      Achievements.award("seat");
      this.say("You get into the " + this.v.name + " and close the door." +
        (Settings.get("hints") === "full" ? " Buckle your seat belt, then start the engine." : ""));
    } else {
      if (this.speed > 0.5) return this.say("You can't get out while moving. Stop first.", true);
      if (this.gear !== "P") return this.say("Shift into park before you get out.", true);
      if (this.engine && (this.o.mode === "test" || this.o.mode === "lesson") && this.arrived)
        return this.say("Turn off the engine before you get out.", true);
      Sound.play("door_open");
      setTimeout(() => Sound.play("door_close"), 700);
      this.inside = false;
      this.walkX = -1; this.walkY = 0;
      if (this.belt) { this.belt = false; }
      this.say(this.engine ? "You get out. The engine is still running. Arrow keys walk around." : "You get out and close the door. Arrow keys walk around.");
      if (this.arrived) this.finish(true);
    }
    this.tutorialCheck();
  }
  walk(dx, dy) {
    if (this.inside || this.finished) return;
    const nx = Math.max(-1, Math.min(1, this.walkX + dx));
    const ny = Math.max(-1, Math.min(2, this.walkY + dy));
    if (nx === this.walkX && ny === this.walkY) {
      return this.say("Edge of the lot. Step back toward the " + this.v.name + ".");
    }
    this.walkX = nx; this.walkY = ny;
    Sound.play("footstep", { pan: nx * 0.65 });
    const rear = this.truck ? "trailer doors and brake lights." : "trunk and taillights.";
    const mid = this.truck ? "drive wheels and air lines." : "rear quarter panel.";
    const spots = {
      "-1,-1": "Front left corner by the headlight and front tire.",
      "0,-1": "In front of the hood and bumper.",
      "1,-1": "Front right corner by the passenger headlight.",
      "-1,0": "At the driver door. Press G or Get in to climb inside.",
      "0,0": "Standing beside the cab roof.",
      "1,0": "At the passenger door and mirror.",
      "-1,1": "Left side beside the " + mid,
      "0,1": "Midway alongside the " + this.v.name + ".",
      "1,1": "Right side beside the fuel door and " + mid,
      "-1,2": "Left rear corner of the " + this.v.name + ".",
      "0,2": "Behind the " + rear,
      "1,2": "Right rear corner of the " + this.v.name + ".",
    };
    this.say(spots[nx + "," + ny] || "Walking beside the " + this.v.name + ".");
  }
  toggleBelt() {
    if (!this.inside) return this.say("Get in first.");
    this.belt = !this.belt;
    Sound.play("belt");
    this.say(this.belt ? "Seat belt buckled." : "Seat belt unbuckled.");
    if (this.belt) Achievements.award("belt");
    this.tutorialCheck();
  }

  // --------------------------------------------------------------- engine
  toggleEngine() {
    if (!this.inside) return this.say("Get in first.");
    if (!this.engine) {
      if (this.gear !== "P") return this.say("Shift into park before starting the engine.", true);
      this.engine = true;
      const start = this.truck ? "engine_start_truck" : "engine_start_car";
      Sound.play(start, { engine: true });
      const startLen = this.truck ? 2900 : 2200;
      this.say("You turn the key. The engine starts." +
        (this.truck ? " Air pressure is building." : ""));
      setTimeout(() => {
        if (!this.engine || this.finished) return;
        this.loops.engine = Sound.loop(this.v.sound, { vol: 0.8 });
        this.loops.road = Sound.loop("road", { vol: 0 });
        this.loops.rumble = Sound.loop("rumble", { vol: 0 });
        if (this.truck) this.say("Air pressure is up to 120. Ready to drive.");
      }, startLen - 300);
      Achievements.award("ignition");
    } else {
      if (this.speed > 0.5) return this.say("Stop before turning off the engine.", true);
      if (this.gear !== "P") return this.say("Shift into park first.", true);
      this.engine = false;
      Object.values(this.loops).forEach(l => l.stop());
      this.loops = {};
      Sound.play("engine_stop", { engine: true });
      this.say("Engine off." + (this.arrived ? " Now get out to finish." : ""));
    }
    this.tutorialCheck();
  }
  horn() {
    if (!this.inside) return this.say("Get in first.");
    Sound.play(this.v.horn);
    Achievements.award("horn");
  }

  // ---------------------------------------------------------------- gears
  shift(g) {
    if (!this.inside) return this.say("Get in first.");
    if (g === this.gear) return this.say(this.gearName(g) + " already.");
    if (!this.engine && g !== "P") return this.say("Start the engine first.", true);
    if (this.gear === "P" && this.brake === 0)
      return this.say("Press the brake pedal before you shift out of park.", true);
    if ((g === "P" || g === "R") && this.speed > 1)
      return this.say("Stop completely before shifting to " + this.gearName(g) + ".", true);
    if (g === "D" && this.gear === "R" && this.speed > 1)
      return this.say("Stop before shifting to drive.", true);
    this.gear = g;
    Sound.play("shift");
    if (g === "P" && this.truck) Sound.play("air_brake");
    this.say(this.gearName(g) + ".");
    if (g === "P") { this.gas = 0; this.speed = 0; }
    if (g === "P" && this.arrived) {
      this.say(this.o.mode === "test" || this.o.mode === "lesson" ?
        "Parked. Turn off the engine and get out to finish." :
        "Parked. Turn off the engine and get out to finish. Or get out now with the engine running.");
    }
    this.tutorialCheck();
  }
  gearName(g) { return { P: "Park", R: "Reverse", N: "Neutral", D: "Drive" }[g]; }

  // --------------------------------------------------------------- pedals
  pressGas() {
    if (!this.inside) return this.walk(0, -1);
    if (this.brake > 0) {
      this.brake = 0;
      this.say("Brake released.");
    } else if (this.gas < 4) {
      this.gas++;
      this.say(["", "Light gas.", "Medium gas.", "Heavy gas.", "Full gas."][this.gas]);
    } else this.say("Full gas already.");
    if (!this.engine) this.say("The engine is off.");
    else if (this.gear === "P" && this.gas > 0) this.say("You're in park. The engine revs, but you don't move.");
    this.tutorialCheck();
  }
  pressBrake() {
    if (!this.inside) return this.walk(0, 1);
    if (this.gas > 0) {
      this.gas = 0;
      this.say("Off the gas.");
    } else if (this.brake < 3) {
      this.brake++;
      this.say(["", "Light brake.", "Firm brake.", "Full brake."][this.brake]);
    } else this.say("Full brake already.");
    this.tutorialCheck();
  }
  fullStop() {
    if (!this.inside) return this.say("Get in first.");
    this.gas = 0; this.brake = 3;
    this.say("Full brake.");
    this.tutorialCheck();
  }

  // ------------------------------------------------------------- steering
  steer(dir) {
    if (!this.inside) return this.walk(dir, 0);
    if (this.speed < 0.5) return this.say("The wheel turns, but you're not moving.");
    this.lane = Math.max(-1.2, Math.min(1.2, this.lane + dir * 0.2));
    this.steered = true;
    if (Math.abs(this.lane) < 0.15) this.sayOnce("center", 2, "Centered in your lane.");
    this.tutorialCheck();
  }
  setSignal(dir, quiet) {
    if (dir === this.signal) dir = 0;
    this.signal = dir;
    if (this.signalTimer) { clearInterval(this.signalTimer); this.signalTimer = null; }
    if (dir) {
      this.signaledAt = this.pos;
      this.signalDir = dir;
      this.startSignalSound();
    }
    if (!quiet) this.say(dir === 0 ? "Signal off." : (dir < 0 ? "Left signal on." : "Right signal on."));
    this.tutorialCheck();
  }
  startSignalSound() {
    if (this.signalTimer) clearInterval(this.signalTimer);
    this.signalTimer = setInterval(() => {
      this.signalTick = 1 - this.signalTick;
      Sound.play(this.signalTick ? "tick" : "tock", { pan: this.signal * 0.5 });
    }, 400);
  }

  // ---------------------------------------------------------------- talk
  status() {
    const parts = [];
    if (!this.inside) parts.push("You are outside the " + this.v.name + ".");
    else {
      parts.push(Math.round(this.speed) + " miles per hour.");
      parts.push("Speed limit " + this.limit + ".");
      parts.push(this.gearName(this.gear) + ".");
      parts.push(this.engine ? "Engine running." : "Engine off.");
      if (!this.belt) parts.push("Seat belt off.");
      if (this.gas) parts.push(["", "Light", "Medium", "Heavy", "Full"][this.gas] + " gas.");
      if (this.brake) parts.push(["", "Light", "Firm", "Full"][this.brake] + " brake.");
      if (this.signal) parts.push(this.signal < 0 ? "Left signal on." : "Right signal on.");
      parts.push(this.laneWords());
    }
    if (this.o.mode !== "free" && this.o.mode !== "lesson") parts.push("Score " + this.score + ".");
    const left = Math.max(0, this.route.length - this.pos);
    parts.push(this.distanceWords(left) + " to go.");
    this.say(parts.join(" "));
  }
  laneWords() {
    const x = this.lane;
    if (Math.abs(x) < 0.2) return "Centered in your lane.";
    const side = x < 0 ? "left" : "right";
    if (Math.abs(x) < 0.55) return "A little to the " + side + ".";
    if (Math.abs(x) <= 1) return "Close to the " + side + " edge.";
    return "Off the road on the " + side + ".";
  }
  distanceWords(ft) {
    if (ft >= 1000) return (ft / FT_PER_MILE).toFixed(1) + " miles";
    return Math.max(10, Math.round(ft / 10) * 10) + " feet";
  }
  next() {
    const e = this.events.find(x => !x.done && x.at >= this.pos - 50 && !x.quiet && x.type !== "limit");
    if (!e) return this.say("Nothing ahead.");
    const d = this.distanceWords(Math.max(0, e.at - this.pos));
    this.say(this.describe(e) + ", in " + d + ".");
  }
  describe(e) {
    switch (e.type) {
      case "stop": return e.name === "stop sign" ? "Stop sign" : e.name === "crosswalk" ? "Crosswalk" : "Weigh station";
      case "light": return "Traffic light" + (e.state ? ", " + e.state : "");
      case "turn": return "Turn " + (e.dir < 0 ? "left" : "right") + " onto " + e.street;
      case "curve": return "Curve to the " + (e.dir < 0 ? "left" : "right") + ", safe speed " + e.safe;
      case "slowcar": return "Slow vehicle ahead";
      case "dest": return "Destination: " + e.label;
      default: return "Speed limit " + e.mph;
    }
  }

  // ---------------------------------------------------------------- tick
  tick(dt) {
    if (this.paused || this.finished) return;
    const v = this.v;
    // Speed.
    let a = 0;
    const moving = this.engine && (this.gear === "D" || this.gear === "R");
    if (moving) {
      const top = this.gear === "R" ? 8 : v.top;
      a += (this.gas / 4) * v.accel * Math.max(0, 1 - this.speed / top);
      // Automatic cars creep forward with no foot on the pedals.
      if (this.gas === 0 && this.brake === 0 && this.speed < 5) a += 2;
    }
    a -= (this.brake / 3) * v.brake;
    a -= 0.5 + this.speed * 0.012;   // rolling and wind drag
    this.speed = Math.max(0, this.speed + a * dt);
    if (this.gear === "P") this.speed = 0;
    const dir = this.gear === "R" ? -1 : 1;
    const moved = this.speed * MPH_TO_FTS * dt * dir;
    this.pos = Math.max(0, this.pos + moved);
    Save.state && (Save.state.stats.miles += Math.abs(moved) / FT_PER_MILE);

    if (this.speed < 0.3) this.stillTime += dt; else this.stillTime = 0;
    if (this.speed < 0.3 && this.wasMoving) { this.wasMoving = false; this.onStopped(); }
    if (this.speed > 2) this.wasMoving = true;
    if (this.speed > 2 && this.inside && !this.belt) {
      if (this.sayOnce("belt", 8, "Ding. Your seat belt is not buckled.", true)) Sound.play("belt_chime");
      if (!this.beltPenalty && (this.o.mode === "test")) { this.beltPenalty = true; this.penalty(10, "You drove without a seat belt.", false); }
    }
    if (this.brake === 3 && this.speed > 25 && !this.truck && this.ready("squeal", 3)) Sound.play("brake_squeal");

    this.updateSounds();
    this.runEvents(dt);
    this.updateLane(dt);
    this.checkSpeed(dt);
    this.tutorialCheck();
  }

  updateSounds() {
    const L = this.loops;
    if (!L.engine) return;
    // Automatic gears: the engine note rises, then drops at each shift.
    const bands = this.truck ? [0, 8, 15, 22, 30, 38, 46, 54, 62, 70, 90] : [0, 15, 28, 42, 58, 75, 200];
    let i = 0;
    while (i < bands.length - 2 && this.speed >= bands[i + 1]) i++;
    const within = (this.speed - bands[i]) / (bands[i + 1] - bands[i]);
    let rate = 0.85 + within * 0.75 + i * 0.05 + this.gas * 0.04;
    if (this.gear === "P" || this.gear === "N") rate = 0.85 + this.gas * 0.35;
    L.engine.setRate(rate);
    if (this.lastBand != null && i > this.lastBand && this.speed > 3) Sound.play("shift", { vol: 0.25, engine: true });
    this.lastBand = i;
    L.road.setVol(Math.min(1, this.speed / 55) * 0.7);
    L.road.setRate(0.8 + Math.min(1, this.speed / 70) * 0.5);
    const edge = Math.abs(this.lane);
    L.rumble.setVol(edge > 0.55 && this.speed > 1 ? Math.min(1, (edge - 0.55) / 0.45) : 0);
    L.rumble.setPan(Math.sign(this.lane) * 0.9);
    L.engine.setPan(0);
  }

  updateLane(dt) {
    if (this.speed < 0.5) return;
    const assisted = Settings.get("steering") === "assisted";
    let drift = 0;
    if (this.curve) {
      drift = this.curve.dir * this.curve.strength * Math.min(1.5, this.speed / 25);
      if (this.speed > this.curve.safe + 8) {
        drift *= 1.8;
        this.sayOnce("curvefast", 4, "Too fast for this curve! Slow down.", true);
      }
      if (assisted) drift *= 0.5;
    } else if (assisted) {
      // Lane assist slowly pulls you back to the middle.
      this.lane -= Math.sign(this.lane) * Math.min(Math.abs(this.lane), 0.05 * dt);
    }
    // Curves push you outward, so steer into them.
    this.lane -= drift * dt;
    const edge = Math.abs(this.lane);
    if (edge > 0.55 && edge <= 1) {
      const side = this.lane < 0 ? "left" : "right";
      if (this.sayOnce("drift", 3, "Drifting " + side + ". Steer " + (side === "left" ? "right" : "left") + ".", true))
        Platform.vibrate(60);
    }
    if (edge > 1) {
      const side = this.lane < 0 ? "left" : "right";
      if (this.speed > 35) {
        Sound.play("crash");
        this.crashed = true;
        this.penalty(30, "You ran off the road on the " + side + " and hit the ditch.", false);
        this.speed = 0; this.gas = 0;
      } else {
        Sound.play("rumble", { vol: 1, pan: Math.sign(this.lane) });
        this.penalty(10, "You ran off the road on the " + side + ".", false);
        this.speed = Math.min(this.speed, 10);
      }
      this.lane = Math.sign(this.lane) * 0.5;
    }
  }

  checkSpeed(dt) {
    const over = this.speed - this.limit;
    if (over > 4) {
      this.overTime += dt;
      if (this.overTime > 2) this.sayOnce("fast", 6, "Too fast. The speed limit is " + this.limit + ".", true);
      if (this.overTime > 6 && this.ready("fastpen", 10))
        this.penalty(over > 15 ? 10 : 5, "Speeding at " + Math.round(this.speed) + " in a " + this.limit + ".");
    } else this.overTime = 0;
  }

  onStopped() {
    // Tell the player where the next stop is if they stopped short.
    const e = this.events.find(x => !x.done && (x.type === "stop" || x.type === "light" || x.type === "dest") && x.at > this.pos);
    if (e) {
      const d = e.at - this.pos;
      const zone = e.type === "dest" ? 250 : 300;
      if (d > zone && d < 900) this.say("Stopped. The " + this.describe(e).toLowerCase() + " is " + this.distanceWords(d) + " ahead.");
    }
  }

  runEvents(dt) {
    const fast = this.speed > 45;
    const far = fast ? 1500 : 800, near = fast ? 600 : 300;
    for (const e of this.events) {
      if (e.done) continue;
      const d = e.at - this.pos;
      if (d > far + 100) break;
      switch (e.type) {
        case "limit":
          if (d <= 0) {
            e.done = true;
            this.limit = e.mph;
            if (!e.quiet) {
              Sound.play("click");
              this.say((e.say ? e.say + " " : "") + "Speed limit " + e.mph + ".");
            }
          }
          break;
        case "stop": this.doStop(e, d, far, near); break;
        case "light": this.doLight(e, d, far, near, dt); break;
        case "turn": this.doTurn(e, d, far, near); break;
        case "curve": this.doCurve(e, d, far); break;
        case "slowcar": this.doSlowCar(e, d, dt); break;
        case "dest": this.doDest(e, d); break;
      }
    }
  }

  doStop(e, d, far, near) {
    if (e.said === 0 && d <= far) {
      e.said = 1;
      this.say(e.warn || ("Stop sign ahead, " + this.distanceWords(d) + "."));
    } else if (e.said === 1 && d <= near && this.speed > 8) {
      e.said = 2;
      this.say(this.describe(e) + ". Brake now.", true);
    }
    if (d <= 300 && d >= -15 && this.speed < 1) {
      e.done = true;
      Sound.play("success", { vol: 0.5 });
      this.say("Good stop." + (e.name === "crosswalk" ? " The person crosses. Thank you, they wave." :
        e.name === "weigh station" ? " You're weighed. Green light, you may go." : " Look both ways. Go when ready."));
      if (Save.state && e.name === "stop sign") { Save.state.stats.goodStops++; Achievements.check(); }
    } else if (d < -15) {
      e.done = true;
      if (e.name === "crosswalk") this.penalty(20, "You didn't stop for the person in the crosswalk!", "horn_car");
      else if (e.name === "weigh station") this.penalty(15, "You skipped the open weigh station.");
      else this.penalty(15, "You ran the stop sign.");
    }
  }

  doLight(e, d, far, near, dt) {
    if (!e.state && d <= far) {
      e.state = e.forceRed || Math.random() < 0.5 ? "red" : "green";
      e.wait = rand(8, 14);
      this.say("Traffic light ahead, " + this.distanceWords(d) + ". It's " + e.state + ".");
      if (e.state === "green" && Math.random() < 0.3) e.willTurnYellow = true;
    }
    if (!e.state) return;
    if (e.state === "red") {
      e.wait -= dt;
      const waitingAtLine = d <= 300 && d >= -10 && this.speed < 1;
      if (waitingAtLine) e.stoppedFor = (e.stoppedFor || 0) + dt;
      if ((waitingAtLine && e.stoppedFor > 3) || (!e.forceRed && e.wait <= 0 && d > 300)) {
        e.state = "green";
        Sound.play(waitingAtLine ? "success" : "click", { vol: 0.55 });
        this.say("The light turns green." + (waitingAtLine ? " Go ahead." : ""));
        if (waitingAtLine && Save.state) Save.state.stats.goodStops++;
      } else if (e.said < 2 && d <= near && this.speed > 8) {
        e.said = 2;
        Sound.play("warn");
        this.say("Red light. Brake now.", true);
      }
    } else if (e.state === "green" && e.willTurnYellow && d < 350 && d > 150) {
      e.willTurnYellow = false;
      e.state = "yellow";
      e.redIn = 3;
      Sound.play("warn");
      this.say("The light turns yellow!", true);
    } else if (e.state === "yellow") {
      e.redIn -= dt;
      if (e.redIn <= 0) { e.state = "red"; e.wait = 6; Sound.play("warn"); this.say("The light is red."); }
    }
    if (d < -10) {
      e.done = true;
      if (e.state === "red") this.penalty(20, "You ran a red light!");
    }
  }

  doTurn(e, d, far, near) {
    const max = this.truck ? 12 : 15;
    const sideWord = e.dir < 0 ? "left" : "right";
    if (e.said === 0 && d <= far) {
      e.said = 1;
      this.say("In " + this.distanceWords(d) + ", turn " + sideWord + " onto " + e.street + "." +
        (Settings.get("hints") === "full" ? " Signal " + sideWord + " and slow to " + max + "." : ""));
    } else if (e.said === 1 && d <= near) {
      e.said = 2;
      this.say("Turn " + sideWord + " ahead." + (this.speed > max + 3 ? " Slow down!" : ""), this.speed > max + 3);
    }
    if (d <= 0) {
      e.done = true;
      const signaled = this.signal === e.dir || (this.signalDir === e.dir && this.pos - (this.signaledAt || -1e9) < 600);
      if (this.speed > max + 6) {
        Sound.play("brake_squeal");
        this.penalty(10, "Too fast for the turn! The tires squeal.", false);
        this.speed = max;
      }
      if (!signaled) this.penalty(5, "You turned without signaling.");
      this.setSignal(0, true);
      this.limit = e.newLimit || this.limit;
      this.say("You turn " + sideWord + " onto " + e.street + ". Speed limit " + this.limit + ".");
      this.lane = 0;
    }
  }

  doCurve(e, d, far) {
    if (e.said === 0 && d <= Math.min(far, 600)) {
      e.said = 1;
      this.say("Curve to the " + (e.dir < 0 ? "left" : "right") + " ahead. Safe speed " + e.safe +
        (Settings.get("hints") === "full" ? ". Steer " + (e.dir < 0 ? "left" : "right") + " in the curve." : "."));
    }
    if (d <= 0 && !this.curve && d > -e.len) this.curve = e;
    if (this.curve === e && d <= -e.len) {
      e.done = true;
      this.curve = null;
      this.say("The road straightens out.");
    }
  }

  doSlowCar(e, d, dt) {
    if (!e.started && d <= 600) {
      e.started = true;
      e.carPos = Math.max(this.pos + 400, e.at);
      e.end = e.carPos + e.len;
      this.say(this.truck ? "A slow car is ahead of you, going about " + e.speed + "." :
        "A slow pickup is ahead of you, going about " + e.speed + ".");
    }
    if (!e.started) return;
    e.carPos += e.speed * MPH_TO_FTS * dt;
    const gap = e.carPos - this.pos;
    if (e.carPos >= e.end) {
      e.done = true;
      this.say("The vehicle ahead turns off. The road is clear.");
      return;
    }
    const safe = this.truck ? 200 : 100;
    if (gap < safe && this.speed > e.speed + 2) {
      if (this.sayOnce("close", 3, "Too close to the vehicle ahead! Slow down.", true)) {
        Sound.play("warn"); Platform.vibrate(150);
        e.closeCount = (e.closeCount || 0) + 1;
        if (e.closeCount === 2) this.penalty(5, "Following too closely.", false);
      }
    }
    if (gap <= 0) {
      Sound.play("crash");
      this.crashed = true;
      this.penalty(30, "You hit the vehicle ahead! Everyone is OK, but it's a fender bender.", false);
      this.speed = 0; this.gas = 0;
      e.done = true;
    }
  }

  doDest(e, d) {
    if (e.said === 0 && d <= 1000) {
      e.said = 1;
      this.say("Your destination, " + e.label + ", is " + this.distanceWords(d) + " ahead on the right.");
    } else if (e.said === 1 && d <= 300) {
      e.said = 2;
      this.say("Destination ahead. Slow down and stop.");
    }
    if (!this.arrived && d <= 250 && d >= -120 && this.speed < 1) {
      this.arrived = true;
      Sound.play("success");
      this.say("You've arrived at " + e.label + ". Shift into park, turn off the engine and get out.");
    }
    // Drove off again after arriving: it counts as passing it.
    if (this.arrived && d < -300 && this.gear !== "P") this.arrived = false;
    if (!this.arrived && d < -300) {
      this.penalty(5, "You drove past your destination. You turn around and come back.");
      e.at = this.pos + 800;
      this.route.length = e.at;
      e.said = 0;
    }
  }

  // ------------------------------------------------------------- tutorial
  tutorialSteps() {
    return [
      { say: "Lesson one. Instructor Diaz sits next to you. \"Let's start at the beginning. Press Get In to get into the car.\"",
        done: () => this.inside },
      { say: "\"Good. Now buckle your seat belt.\"", done: () => this.belt },
      { say: "\"The car is in park. Start the engine.\"", done: () => this.engine },
      { say: "\"Now hold the brake. Press Brake once.\"", done: () => this.brake > 0 },
      { say: "\"Keep your foot on the brake and shift into Drive.\"", done: () => this.gear === "D" },
      { say: "\"Release the brake by pressing Gas once, then press Gas again to speed up. Get up to 15 miles per hour.\"",
        done: () => this.speed >= 14 },
      { say: "\"Nice. Press Status any time to hear your speed. Keep it under 25. Soon the road curves left. When it does, steer left to stay in your lane. Listen for the rumble strip. It means you're drifting.\"",
        done: () => this.pos > 1700 },
      { say: "\"Good steering. See the orange cone at the end of the lot? Ease off the gas, then brake gently and stop near it.\"",
        done: () => this.arrived },
      { say: "\"Perfect. Shift into Park.\"", done: () => this.gear === "P" },
      { say: "\"Turn off the engine.\"", done: () => !this.engine },
      { say: "\"And get out. That's lesson one!\"", done: () => !this.inside },
    ];
  }
  // Speak the instructor's line for the current step after a short pause.
  // If the player has already done that step by then, stay quiet: the
  // next step's line is on its way, and saying it twice would repeat it.
  tutorialSay(delay) {
    const step = this.tutorialStep;
    const steps = this.tutorialSteps();
    if (step >= steps.length) return;
    setTimeout(() => {
      if (!this.finished && this.tutorialStep === step) this.say(steps[step].say);
    }, delay || 400);
  }
  tutorialCheck() {
    if (!this.o.tutorial || this.finished) return;
    const steps = this.tutorialSteps();
    if (this.tutorialStep >= steps.length) return;
    if (steps[this.tutorialStep].done()) {
      this.tutorialStep++;
      if (this.tutorialStep < steps.length) this.tutorialSay();
    }
  }
  tutorialHint() {
    const steps = this.tutorialSteps();
    if (this.o.tutorial && this.tutorialStep < steps.length) this.say(steps[this.tutorialStep].say);
  }

  // --------------------------------------------------------------- finish
  finish(completed) {
    if (this.finished) return;
    this.finished = true;
    this.stop();
    const result = { completed, score: this.score, issues: this.issues, crashed: this.crashed,
      engineLeftOn: this.engine };
    if (completed && this.score === 100 && this.o.mode !== "lesson") Achievements.award("smooth");
    Achievements.check();
    Save.write();
    this.o.onFinish(result);
  }
  abandon() { this.finish(false); }
}
