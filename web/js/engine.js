// Road Ready: the parts every screen uses. Sounds, spoken announcements,
// saving the game, settings, and the small bridges to Sona and Android.
"use strict";

// ---------------------------------------------------------------- platform
// RR_PLATFORM is "sona" when the Sona launcher serves the game (it adds a
// save file), "android" inside the Android app, otherwise "web".
const Platform = {
  name: window.RRAndroid ? "android" : (window.RR_PLATFORM || "web"),
  get isAndroid() { return this.name === "android"; },
  get isSona() { return this.name === "sona"; },
  get isApple() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  },
  get touch() { return window.matchMedia("(pointer: coarse)").matches; },

  // Orientation: "auto", "portrait" or "landscape".
  setOrientation(mode) {
    document.body.dataset.orientation = mode;
    if (this.isAndroid && window.RRAndroid.setOrientation) {
      window.RRAndroid.setOrientation(mode);
      return true;
    }
    // Browsers only allow locking in full screen, and Safari not at all.
    try {
      if (mode === "auto") { screen.orientation.unlock(); return true; }
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock(mode).catch(() => {});
        return true;
      }
    } catch (e) { /* not supported here */ }
    return false;
  },
  canLockOrientation() {
    return this.isAndroid || (!this.isApple && !!(screen.orientation && screen.orientation.lock) && this.touch);
  },
  vibrate(ms) {
    if (!Settings.get("vibrate")) return;
    if (this.isAndroid && window.RRAndroid.vibrate) window.RRAndroid.vibrate(ms);
    else if (navigator.vibrate) navigator.vibrate(ms);
  },
  keepScreenOn(on) {
    if (this.isAndroid && window.RRAndroid.keepScreenOn) window.RRAndroid.keepScreenOn(on);
  },
  quit() {
    if (this.isAndroid && window.RRAndroid.quit) window.RRAndroid.quit();
    else window.close();
  },
};

// ---------------------------------------------------------------- settings
const Settings = {
  key: "roadready.settings.v1",
  defaults: {
    volume: 80,           // 0 to 100
    engineVolume: 70,     // engine and road noise, 0 to 100
    orientation: "auto",  // auto, portrait, landscape
    voice: "reader",      // reader (screen reader), builtin, or both
    voiceRate: 1.1,
    steering: "assisted", // assisted or normal
    hints: "full",        // full or short
    vibrate: true,
  },
  values: {},
  load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(this.key) || "{}"); } catch (e) { /* use defaults */ }
    this.values = Object.assign({}, this.defaults, saved);
  },
  get(k) { return this.values[k]; },
  set(k, v) {
    this.values[k] = v;
    try { localStorage.setItem(this.key, JSON.stringify(this.values)); } catch (e) { /* private mode */ }
    if (k === "volume" || k === "engineVolume") Sound.applyVolume();
  },
};

// ------------------------------------------------------------ announcements
// Screen readers (Linda, Orca, TalkBack, VoiceOver) read text put in the
// live regions. Two polite regions take turns so the same message twice
// in a row is still read. Urgent messages use the assertive region.
const Speech = {
  turn: 0,
  last: "",
  history: [],
  say(text, urgent) {
    if (!text) return;
    this.last = text;
    this.history.push(text);
    if (this.history.length > 30) this.history.shift();
    const log = document.getElementById("message-log");
    if (log) {
      const li = document.createElement("li");
      li.textContent = text;
      log.prepend(li);
      while (log.children.length > 10) log.lastChild.remove();
    }
    const mode = Settings.get("voice");
    if (mode !== "builtin") {
      let region;
      if (urgent) region = document.getElementById("live-assertive");
      else {
        this.turn = 1 - this.turn;
        region = document.getElementById(this.turn ? "live-polite-a" : "live-polite-b");
        const other = document.getElementById(this.turn ? "live-polite-b" : "live-polite-a");
        other.textContent = "";
      }
      region.textContent = "";
      // A short gap makes screen readers notice the change.
      setTimeout(() => { region.textContent = text; }, 30);
    }
    if (mode !== "reader" && "speechSynthesis" in window) {
      if (urgent) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = Settings.get("voiceRate");
      speechSynthesis.speak(u);
    }
  },
  repeat() { this.say(this.last || "Nothing to repeat yet."); },
  stop() { if ("speechSynthesis" in window) speechSynthesis.cancel(); },
};

// ------------------------------------------------------------------ sounds
const Sound = {
  ctx: null,
  master: null,
  engineBus: null,
  buffers: {},
  names: ["achievement", "air_brake", "bank_atm", "bank_denied", "bank_open", "belt", "belt_chime",
    "brake_squeal", "cash", "click", "crash", "door_close", "door_lock", "door_open", "door_unlock",
    "engine_car", "engine_chevy", "engine_corvette", "engine_ford", "engine_sport",
    "engine_start_car", "engine_start_truck", "engine_stop", "engine_truck", "fail",
    "footstep", "horn_car", "horn_truck", "job_hired", "lease_sign", "phone_dial", "phone_hangup",
    "phone_ring", "phone_text", "road", "rumble", "shift", "success", "tick", "tock", "warn"],

  // Browsers only allow sound after the player presses something.
  unlock() {
    if (this.ctx) {
      // A device with no working sound output refuses to resume. The game
      // carries on silently, with speech still working.
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.engineBus = this.ctx.createGain();
    this.engineBus.connect(this.master);
    this.applyVolume();
    this.names.forEach(n => this.load(n));
  },
  load(name) {
    return fetch("sounds/" + name + ".wav")
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(data => new Promise((ok, bad) => this.ctx.decodeAudioData(data, ok, bad)))
      .then(buf => { this.buffers[name] = buf; })
      .catch(e => console.warn("Sound did not load:", name, e));
  },
  applyVolume() {
    if (!this.ctx) return;
    this.master.gain.value = Settings.get("volume") / 100;
    this.engineBus.gain.value = Settings.get("engineVolume") / 100;
  },
  _make3DPanner(pan) {
    if (this.ctx.createPanner) {
      const p = this.ctx.createPanner();
      p.panningModel = "HRTF";
      p.distanceModel = "inverse";
      if (p.positionX) {
        p.positionX.value = pan * 2.5;
        p.positionY.value = 0;
        p.positionZ.value = -1.0;
      } else if (p.setPosition) {
        p.setPosition(pan * 2.5, 0, -1.0);
      }
      return p;
    }
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      return p;
    }
    return null;
  },
  play(name, opts) {
    opts = opts || {};
    if (!this.ctx || !this.buffers[name]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    if (opts.rate) src.playbackRate.value = opts.rate;
    const g = this.ctx.createGain();
    g.gain.value = opts.vol == null ? 1 : opts.vol;
    let node = src.connect(g);
    if (opts.pan) {
      const p = this._make3DPanner(opts.pan);
      if (p) node = node.connect(p);
    }
    node.connect(opts.engine ? this.engineBus : this.master);
    src.start();
    return src;
  },
  // A looping sound whose speed, volume and side can change while it plays.
  loop(name, opts) {
    opts = opts || {};
    const handle = { src: null, gain: null, pan: null, name,
      setRate(r) { if (this.src) this.src.playbackRate.setTargetAtTime(r, Sound.ctx.currentTime, 0.08); },
      setVol(v) { if (this.gain) this.gain.gain.setTargetAtTime(v, Sound.ctx.currentTime, 0.08); },
      setPan(p) { if (this.pan) this.pan.pan.setTargetAtTime(p, Sound.ctx.currentTime, 0.05); },
      stop() { try { if (this.src) this.src.stop(); } catch (e) { /* already stopped */ } this.src = null; },
    };
    if (!this.ctx || !this.buffers[name]) return handle;
    handle.src = this.ctx.createBufferSource();
    handle.src.buffer = this.buffers[name];
    handle.src.loop = true;
    handle.gain = this.ctx.createGain();
    handle.gain.gain.value = opts.vol == null ? 1 : opts.vol;
    let node = handle.src.connect(handle.gain);
    if (this.ctx.createStereoPanner) {
      handle.pan = this.ctx.createStereoPanner();
      node = node.connect(handle.pan);
    }
    node.connect(opts.engine === false ? this.master : this.engineBus);
    handle.src.start();
    return handle;
  },
};

// -------------------------------------------------------------- saved game
function newGameState() {
  return {
    version: 1,
    money: RR_DATA.prices.startMoney,
    chapter: 0,
    scenesSeen: [],
    licenses: { car: false, cdl: false },
    paid: { carSchool: false, cdlSchool: false, cdlBonus: false },
    lessons: { carBasics: false, carWritten: false, carRoad: false,
      pretrip: false, cdlWritten: false, cdlRoad: false },
    owned: [],
    activeCar: null,       // the car you drive for jobs
    activeTruck: null,     // the truck you drive for hauls
    testDriven: [],        // vehicles you may now buy
    achievements: {},      // id: date earned
    stats: { miles: 0, carJobs: 0, truckJobs: 0, ownTruckHauls: 0, goodStops: 0,
      perfectDrives: 0, earned: 0 },
    jobs: [],
    apartment: { rented: false, inside: false, locked: true, rent: RR_DATA.prices.apartmentRent },
    employment: { hired: false, roleId: null, roleName: "", employer: "", pay: 0, shifts: 0 },
    bank: { opened: false, accountNo: "", checking: 0, savings: 0, directDeposit: true, history: [] },
    phone: { model: null, modelName: "", tier: 0, number: "", texts: [] },
    savedAt: 0,
  };
}

const Save = {
  key: "roadready.save.v1",
  state: null,
  hasGame() { return !!this.read(); },
  read() {
    try { return JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) { return null; }
  },
  load() {
    const data = this.read();
    if (!data) return false;
    // Fill in anything a newer version added.
    const fresh = newGameState();
    this.state = Object.assign(fresh, data);
    ["licenses", "paid", "lessons", "stats", "apartment", "employment", "bank", "phone"].forEach(k => {
      this.state[k] = Object.assign(fresh[k] || {}, data[k] || {});
    });
    return true;
  },
  start() { this.state = newGameState(); this.write(); },
  write() {
    if (!this.state) return;
    this.state.savedAt = Date.now();
    const text = JSON.stringify(this.state);
    try { localStorage.setItem(this.key, text); } catch (e) { /* private mode */ }
    // On Sona, also keep a copy in a file in your home folder.
    if (Platform.isSona) {
      fetch("save", { method: "PUT", body: text }).catch(() => {});
    }
  },
  // On Sona the file copy wins if it is newer, for example after the
  // browser's data was cleared.
  syncFromDisk() {
    if (!Platform.isSona) return Promise.resolve();
    return fetch("save").then(r => r.ok ? r.json() : null).then(disk => {
      const local = this.read();
      if (disk && (!local || (disk.savedAt || 0) > (local.savedAt || 0))) {
        localStorage.setItem(this.key, JSON.stringify(disk));
      }
    }).catch(() => {});
  },
  erase() {
    localStorage.removeItem(this.key);
    this.state = null;
    if (Platform.isSona) fetch("save", { method: "DELETE" }).catch(() => {});
  },
};

// ------------------------------------------------------------ achievements
const Achievements = {
  has(id) { return !!(Save.state && Save.state.achievements[id]); },
  award(id) {
    if (!Save.state || this.has(id)) return false;
    const a = RR_DATA.achievements.find(x => x.id === id);
    if (!a) return false;
    Save.state.achievements[id] = new Date().toISOString().slice(0, 10);
    Save.write();
    setTimeout(() => {
      Sound.play("achievement");
      Speech.say("Achievement unlocked: " + a.name + ". " + a.about);
      Platform.vibrate(80);
    }, 600);
    return true;
  },
  // Achievements that depend on totals are checked after each change.
  check() {
    const s = Save.state;
    if (!s) return;
    if (s.money >= 10000) this.award("rich");
    if (s.owned.length >= 4) this.award("collector");
    if (s.stats.miles >= 50) this.award("miles");
    if (s.stats.goodStops >= 10) this.award("stops10");
  },
};

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}
