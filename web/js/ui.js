// Road Ready: the screens. Every screen starts with a heading that gets
// focus, so screen readers read where you are. Everything is a real
// button, so Linda, TalkBack and VoiceOver can use it.
"use strict";

// ------------------------------------------------------------------ helpers
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// A button. If blocked is set, the button still works but only says why
// it can't be used, so the reason is never hidden from anyone.
function btn(label, onClick, opts) {
  opts = opts || {};
  const b = h("button", { type: "button", class: opts.class || null,
    "aria-describedby": opts.descId || null, "aria-pressed": opts.pressed == null ? null : String(opts.pressed) }, label);
  if (opts.blocked) {
    b.setAttribute("aria-disabled", "true");
    b.addEventListener("click", () => { Sound.play("fail", { vol: 0.5 }); Speech.say(opts.blocked); });
  } else {
    b.addEventListener("click", () => { Sound.unlock(); if (!opts.silent) Sound.play("click"); onClick(); });
  }
  return b;
}

function para(text) { return h("p", {}, text); }

const UI = {
  backFn: null,
  drive: null,
  // Show a screen. build() returns the content. back: what Back/Escape does.
  show(title, build, back) {
    const screen = document.getElementById("screen");
    screen.innerHTML = "";
    const h1 = h("h1", { tabindex: "-1" }, title);
    screen.append(h1);
    const content = build();
    if (content) screen.append(...[].concat(content));
    document.title = title + " - Road Ready";
    this.backFn = back || null;
    window.scrollTo(0, 0);
    setTimeout(() => h1.focus(), 50);
  },
  back() {
    if (this.backFn) { Sound.play("click"); this.backFn(); return true; }
    return false;
  },
  backButton(label, fn) { return btn(label || "Back", fn, { class: "back" }); },
};

// ---------------------------------------------------------------- the title
function titleScreen() {
  UI.show("Road Ready", () => {
    const has = Save.hasGame();
    return [
      para("A car and truck driving game you play by ear. Learn to drive, earn your license and your CDL, buy cars and trucks, and haul freight for Uncle Ray."),
      h("div", { class: "menu" },
        has && btn("Continue your game", () => { Save.load(); goTown(); }),
        btn("New game", () => has ? confirmNewGame() : startNewGame()),
        btn("How to play", () => helpScreen(titleScreen)),
        btn("Settings", () => settingsScreen(titleScreen)),
        btn("Credits", creditsScreen),
        (Platform.isAndroid || Platform.isSona) && btn("Quit", () => { Save.write(); Platform.quit(); }),
      ),
      h("p", { class: "small" }, "Version " + RR_VERSION + ". " +
        (Platform.touch ? "Tip: turn your volume up. Headphones help you hear which side the road edge is on." :
          "Tip: headphones help you hear which side the road edge is on. On the driving screen, Linda switches to focus mode so the driving keys work.")),
    ];
  }, null);
}

function confirmNewGame() {
  UI.show("Start a new game?", () => [
    para("Your saved game will be erased. Your settings stay."),
    h("div", { class: "menu" },
      btn("Yes, start over", startNewGame),
      btn("No, keep my game", titleScreen)),
  ], titleScreen);
}

function startNewGame() {
  Save.start();
  goTown();
}

// ---------------------------------------------------------------- the story
// Move the story along when a chapter's goal is done, then show town.
function goTown() {
  const s = Save.state;
  while (s.chapter < RR_DATA.story.length - 1 && RR_DATA.story[s.chapter].done(s)) {
    s.chapter++;
    if (s.chapter === 4 && !s.paid.cdlBonus) {
      s.paid.cdlBonus = true;
      s.money += RR_DATA.prices.cdlBonus;
    }
  }
  if (s.chapter === RR_DATA.story.length - 1) Achievements.award("story");
  Achievements.check();
  Save.write();
  if (!s.scenesSeen.includes(s.chapter)) {
    s.scenesSeen.push(s.chapter);
    Save.write();
    return sceneScreen(s.chapter, townScreen);
  }
  townScreen();
}

function sceneScreen(i, then) {
  const ch = RR_DATA.story[i];
  UI.show(ch.title, () => [
    ...ch.scene.map(para),
    h("p", { class: "goal" }, "Goal: " + ch.goal),
    h("div", { class: "menu" }, btn("Continue", then)),
  ], then);
}

function storyScreen() {
  const s = Save.state;
  UI.show("Your story", () => [
    h("p", { class: "goal" }, "Current goal: " + RR_DATA.story[s.chapter].goal),
    para("Choose a chapter to hear it again."),
    h("div", { class: "menu" },
      RR_DATA.story.slice(0, s.chapter + 1).map((ch, i) => btn(ch.title, () => sceneScreen(i, storyScreen))),
      UI.backButton("Back to town", townScreen)),
  ], townScreen);
}

// ------------------------------------------------------------------- town
function licenseWords() {
  const L = Save.state.licenses;
  return L.cdl ? "Driver's license and CDL" : L.car ? "Driver's license" : "No license yet";
}

function townScreen() {
  const s = Save.state;
  const car = s.activeCar ? vehicleById(s.activeCar).name : null;
  const truck = s.activeTruck ? vehicleById(s.activeTruck).name : null;
  UI.show("Cedar Falls", () => [
    h("p", { class: "status" }, "Money: " + money(s.money) + ". " + licenseWords() + ". " +
      (car ? "Your car: " + car + ". " : "") + (truck ? "Your truck: " + truck + "." : "")),
    h("p", { class: "goal" }, "Goal: " + RR_DATA.story[s.chapter].goal),
    h("h2", {}, "Places"),
    h("div", { class: "menu" },
      btn("Driving school", schoolScreen),
      btn("Rosa's car lot", () => dealerScreen("car")),
      btn("Big Rig truck dealer", () => dealerScreen("truck")),
      btn("Job board", jobsScreen),
      btn("Your garage", garageScreen)),
    h("h2", {}, "Game"),
    h("div", { class: "menu" },
      btn("Story", storyScreen),
      btn("Achievements", achievementsScreen),
      btn("Settings", () => settingsScreen(townScreen)),
      btn("How to play", () => helpScreen(townScreen)),
      btn("Save and go to the title screen", () => { Save.write(); Speech.say("Game saved."); titleScreen(); })),
  ], () => { Save.write(); titleScreen(); });
}

// ---------------------------------------------------------- driving school
function schoolScreen() {
  const s = Save.state, P = RR_DATA.prices, L = s.lessons;
  const carCost = P.carSchool + P.licenseFee, cdlCost = P.cdlSchool + P.cdlFee;
  UI.show("Driving school", () => {
    const out = [para("Instructor Diaz looks up from her desk. \"What can I do for you?\"")];
    out.push(h("h2", {}, "Driver's license course"));
    if (s.licenses.car) out.push(para("Done. You have your driver's license."));
    else if (!s.paid.carSchool) {
      out.push(para("Three steps: a first lesson in the school car, a written test on the rules of the road, and the road test. " +
        "The course costs " + money(carCost) + ", including your license fee."));
      out.push(h("div", { class: "menu" }, btn("Sign up for " + money(carCost), () => {
        if (s.money < carCost) return Speech.say("You don't have enough money.");
        s.money -= carCost; s.paid.carSchool = true; Save.write();
        Sound.play("cash");
        Speech.say("You're signed up. Start with lesson one.");
        schoolScreen();
      }, { blocked: s.money < carCost ? "You need " + money(carCost) + "." : null })));
    } else {
      out.push(h("div", { class: "menu" },
        btn((L.carBasics ? "Done: " : "") + "Lesson 1: Car basics", carLesson),
        btn((L.carWritten ? "Done: " : "") + "Written test: rules of the road", carWrittenTest),
        btn("Road test", carRoadTest, { blocked: !(L.carBasics && L.carWritten) ?
          "Finish lesson one and the written test first." : null })));
    }
    out.push(h("h2", {}, "CDL course"));
    if (s.licenses.cdl) out.push(para("Done. You have your CDL."));
    else if (!s.licenses.car) out.push(para("You need a driver's license before CDL training."));
    else if (!s.paid.cdlSchool) {
      out.push(para("A commercial driver's license lets you drive big trucks. Three steps: the pre-trip inspection, the CDL written test, and the truck road test. " +
        "It costs " + money(cdlCost) + ", including your CDL fee."));
      out.push(h("div", { class: "menu" }, btn("Sign up for " + money(cdlCost), () => {
        if (s.money < cdlCost) return;
        s.money -= cdlCost; s.paid.cdlSchool = true; Save.write();
        Sound.play("cash");
        Speech.say("You're signed up for CDL training.");
        schoolScreen();
      }, { blocked: s.money < cdlCost ? "You need " + money(cdlCost) + ". You have " + money(s.money) + ". Try the job board." : null })));
    } else {
      out.push(h("div", { class: "menu" },
        btn((L.pretrip ? "Done: " : "") + "Pre-trip inspection", pretripTest),
        btn((L.cdlWritten ? "Done: " : "") + "CDL written test", cdlWrittenTest),
        btn("Truck road test", cdlRoadTest, { blocked: !(L.pretrip && L.cdlWritten) ?
          "Pass the pre-trip inspection and the CDL written test first." : null })));
    }
    out.push(h("div", { class: "menu" }, UI.backButton("Back to town", goTown)));
    return out;
  }, goTown);
}

function carLesson() {
  startDrive({ vehicle: RR_DATA.schoolCar, route: makeLessonRoute(), mode: "lesson", tutorial: true,
    title: "Lesson 1: Car basics",
    intro: "You're standing next to the driving school car in the parking lot.",
    onFinish: r => {
      const s = Save.state;
      if (!r.completed) return resultScreen("Lesson stopped", [
        "\"No problem,\" says Instructor Diaz. \"We'll start again when you're ready.\"",
      ], [btn("Start lesson one again", carLesson), btn("Back to the driving school", schoolScreen)]);
      s.lessons.carBasics = true;
      Achievements.award("lesson1");
      Save.write();
      resultScreen("Lesson 1 complete", [
        "Instructor Diaz nods. \"You're a natural. Next, the written test. Then the road test.\"",
      ], [btn("Back to the driving school", schoolScreen)]);
    } });
}

function carRoadTest() {
  startDrive({ vehicle: RR_DATA.schoolCar, route: makeRoadTestRoute("car"), mode: "test",
    title: "Road test",
    intro: "Instructor Diaz gets in with a clipboard. \"Follow my directions. You need 80 points to pass. Get in when you're ready.\"",
    onFinish: r => {
      const s = Save.state;
      const pass = r.completed && r.score >= 80 && !r.crashed;
      if (pass) {
        s.lessons.carRoad = true; s.licenses.car = true;
        Achievements.award("license");
        Save.write();
      }
      resultScreen(pass ? "You passed!" : "Not this time", [
        "Your score: " + r.score + " out of 100.",
        r.issues.length ? "Notes: " + r.issues.join(" ") : "No mistakes at all.",
        pass ? "Instructor Diaz smiles and signs your form. \"Congratulations. Here's your driver's license.\"" :
          (r.crashed ? "\"We can't pass you after a crash. Let's try again.\"" : "\"You need 80 to pass. Practice and try again.\""),
      ], [pass ? btn("Back to town", goTown) : btn("Try the road test again", carRoadTest),
        btn("Back to the driving school", schoolScreen)], pass);
    } });
}

function cdlRoadTest() {
  startDrive({ vehicle: RR_DATA.schoolTruck, route: makeRoadTestRoute("truck"), mode: "test",
    title: "Truck road test",
    intro: "The examiner climbs into the cab. \"Trucks speed up slowly and stop slowly. Give yourself room, take turns slow, and you'll do fine. You need 80 points.\"",
    onFinish: r => {
      const s = Save.state;
      const pass = r.completed && r.score >= 80 && !r.crashed;
      if (pass) {
        s.lessons.cdlRoad = true; s.licenses.cdl = true;
        Achievements.award("cdl");
        Save.write();
      }
      resultScreen(pass ? "You earned your CDL!" : "Not this time", [
        "Your score: " + r.score + " out of 100.",
        r.issues.length ? "Notes: " + r.issues.join(" ") : "No mistakes at all.",
        pass ? "The examiner shakes your hand. \"Welcome to the trucking life.\"" :
          "\"You need 80 to pass. Come back and try again.\"",
      ], [pass ? btn("Back to town", goTown) : btn("Try the truck road test again", cdlRoadTest),
        btn("Back to the driving school", schoolScreen)], pass);
    } });
}

// ------------------------------------------------------------- the tests
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Ask questions one at a time. need: how many right to pass.
function quiz(title, questions, count, need, onDone) {
  const qs = shuffle(questions).slice(0, count);
  let i = 0, right = 0;
  function ask() {
    const q = qs[i];
    UI.show(title + ": question " + (i + 1) + " of " + qs.length, () => [
      h("p", { class: "question" }, q.q),
      h("div", { class: "menu" }, q.a.map((ans, n) => btn(ans, () => answer(n), { silent: true }))),
      h("div", { class: "menu" }, UI.backButton("Stop the test", schoolScreen)),
    ], schoolScreen);
  }
  function answer(n) {
    const q = qs[i];
    const ok = n === q.c;
    if (ok) right++;
    Sound.play(ok ? "success" : "fail");
    UI.show(ok ? "Correct" : "Not quite", () => [
      !ok && para("The right answer: " + q.a[q.c] + "."),
      para(q.why),
      h("div", { class: "menu" }, btn(i + 1 < qs.length ? "Next question" : "See your result", () => {
        i++;
        if (i < qs.length) ask(); else onDone(right, qs.length, right >= need);
      })),
    ], schoolScreen);
  }
  ask();
}

function carWrittenTest() {
  quiz("Written test", RR_DATA.carTest, 10, 8, (right, total, pass) => {
    const s = Save.state;
    if (pass) { s.lessons.carWritten = true; Achievements.award("written"); }
    if (right === total) Achievements.award("perfectTest");
    Save.write();
    resultScreen(pass ? "You passed the written test" : "You didn't pass this time", [
      "You got " + right + " of " + total + " right. You need 8 to pass.",
    ], [pass ? btn("Back to the driving school", schoolScreen) : btn("Take the test again", carWrittenTest),
      !pass && btn("Back to the driving school", schoolScreen)], pass);
  });
}

function cdlWrittenTest() {
  quiz("CDL written test", RR_DATA.cdlTest, 10, 8, (right, total, pass) => {
    const s = Save.state;
    if (pass) { s.lessons.cdlWritten = true; Achievements.award("cdlWritten"); }
    if (right === total) Achievements.award("perfectTest");
    Save.write();
    resultScreen(pass ? "You passed the CDL written test" : "You didn't pass this time", [
      "You got " + right + " of " + total + " right. You need 8 to pass.",
    ], [pass ? btn("Back to the driving school", schoolScreen) : btn("Take the test again", cdlWrittenTest),
      !pass && btn("Back to the driving school", schoolScreen)], pass);
  });
}

function pretripTest() {
  UI.show("Pre-trip inspection", () => [
    para("Before every trip, a truck driver walks around the truck and checks it. Instructor Diaz walks with you. Answer each check. You need 5 of 6 right."),
    h("div", { class: "menu" }, btn("Start the inspection", () =>
      quiz("Pre-trip inspection", RR_DATA.pretrip, 6, 5, (right, total, pass) => {
        const s = Save.state;
        if (pass) { s.lessons.pretrip = true; Achievements.award("pretrip"); }
        Save.write();
        resultScreen(pass ? "Inspection passed" : "Inspection not passed", [
          "You got " + right + " of " + total + " right.",
          pass ? "\"Good eyes. That's how you stay safe out there.\"" : "\"Let's walk around it again.\"",
        ], [pass ? btn("Back to the driving school", schoolScreen) : btn("Try the inspection again", pretripTest),
          !pass && btn("Back to the driving school", schoolScreen)], pass);
      })), UI.backButton("Back", schoolScreen)),
  ], schoolScreen);
}

// ---------------------------------------------------------- the dealers
function dealerScreen(kind) {
  const s = Save.state;
  const car = kind === "car";
  const needs = car ? s.licenses.car : s.licenses.cdl;
  const needWord = car ? "a driver's license" : "a CDL";
  UI.show(car ? "Rosa's car lot" : "Big Rig truck dealer", () => {
    const out = [
      para(car ? "Rosa waves from the office. \"Take your time. Every car here runs. Test drive first, then buy.\"" :
        "A salesman in a ball cap nods. \"Any truck here, you can take around the block first.\""),
      h("p", { class: "status" }, "You have " + money(s.money) + "."),
    ];
    RR_DATA.vehicles.filter(v => v.kind === kind).forEach(v => {
      const owned = s.owned.includes(v.id);
      const driven = s.testDriven.includes(v.id);
      const descId = "about-" + v.id;
      out.push(h("h2", {}, v.name + ", " + money(v.price) + (owned ? ", you own this" : "")));
      out.push(h("p", { id: descId }, v.about + " Top speed " + v.top + " miles per hour." +
        (driven && !owned ? " You've test driven it." : "")));
      let buyBlock = null;
      if (owned) buyBlock = "You already own the " + v.name + ".";
      else if (!needs) buyBlock = "You need " + needWord + " to buy this.";
      else if (!driven) buyBlock = "Test drive the " + v.name + " before you buy it.";
      else if (s.money < v.price) buyBlock = "You need " + money(v.price) + ". You have " + money(s.money) + ".";
      out.push(h("div", { class: "menu row" },
        btn("Test drive the " + v.name, () => testDrive(v, kind), {
          blocked: !needs ? "You need " + needWord + " to test drive." : null }),
        btn("Buy the " + v.name, () => buy(v, kind), { blocked: buyBlock })));
    });
    out.push(h("div", { class: "menu" }, UI.backButton("Back to town", goTown)));
    return out;
  }, goTown);
}

function testDrive(v, kind) {
  startDrive({ vehicle: v, route: makeRoute(kind, kind === "car" ? 0.6 : 0.9,
    { dest: "the dealer's lot", types: ["stop", "curve", "turn", "limit"] }), mode: "testdrive",
    title: "Test drive: " + v.name,
    intro: (kind === "car" ? "Rosa hands you the keys. " : "The salesman hands you the keys. ") +
      "\"Take it around the block and bring it back to the lot.\" The " + v.name + " is parked in front of you.",
    onFinish: r => {
      const s = Save.state;
      if (!r.completed) return resultScreen("Test drive stopped", [
        "You bring it back early. Finish a test drive before you can buy the " + v.name + ".",
      ], [btn("Test drive the " + v.name + " again", () => testDrive(v, kind)), btn("Back to the dealer", () => dealerScreen(kind))]);
      if (!s.testDriven.includes(v.id)) s.testDriven.push(v.id);
      Achievements.award("testdrive");
      Save.write();
      resultScreen(r.crashed ? "That didn't go well" : "Back at the lot", [
        r.crashed ? "\"I'll let it slide this once,\" " + (kind === "car" ? "Rosa" : "the salesman") + " sighs." :
          "\"So, what do you think?\"",
        "You can now buy the " + v.name + " for " + money(v.price) + ".",
      ], [btn("Buy the " + v.name, () => buy(v, kind)), btn("Back to the dealer", () => dealerScreen(kind))]);
    } });
}

function buy(v, kind) {
  const s = Save.state;
  if (s.owned.includes(v.id)) return Speech.say("You already own it.");
  if (s.money < v.price) return Speech.say("You need " + money(v.price) + ". You have " + money(s.money) + ".");
  s.money -= v.price;
  s.owned.push(v.id);
  if (kind === "car") { s.activeCar = v.id; Achievements.award("firstCar"); }
  else { s.activeTruck = v.id; Achievements.award("ownTruck"); }
  Achievements.check();
  Save.write();
  Sound.play("cash");
  resultScreen("You bought the " + v.name, [
    "You hand over " + money(v.price) + " and get the keys. You have " + money(s.money) + " left.",
    "It's now your main " + kind + ". It's parked in your garage.",
  ], [btn("Back to town", goTown), btn("Go to your garage", garageScreen)], true);
}

// ---------------------------------------------------------------- jobs
function newJob(kind, avoid) {
  const list = (kind === "car" ? RR_DATA.carJobs : RR_DATA.truckJobs).filter(j => !(avoid || []).includes(j.what));
  const j = pick(list.length ? list : (kind === "car" ? RR_DATA.carJobs : RR_DATA.truckJobs));
  return Object.assign({ kind }, j, { to: j.to.replace("{street}", pick(RR_DATA.streets)).replace("{town}", pick(RR_DATA.towns)) });
}

function makeJobs() {
  const s = Save.state;
  const jobs = [];
  const hasCar = s.owned.some(id => vehicleById(id).kind === "car");
  const add = kind => { for (let n = 0; n < 3; n++) jobs.push(newJob(kind, jobs.map(x => x.what))); };
  if (hasCar) add("car");
  if (s.licenses.cdl) add("truck");
  s.jobs = jobs;
  s.jobsFor = jobsKey();
  Save.write();
}

// Jobs depend on having a car and a CDL; new ones appear when that changes.
function jobsKey() {
  const s = Save.state;
  return (s.owned.some(id => vehicleById(id).kind === "car") ? "car" : "") + (s.licenses.cdl ? "+cdl" : "");
}

function jobsScreen() {
  const s = Save.state;
  if (!s.jobs || !s.jobs.length || s.jobsFor !== jobsKey()) makeJobs();
  UI.show("Job board", () => {
    const out = [];
    if (!s.jobs.length) {
      out.push(para(s.licenses.car ? "Delivery jobs need a car of your own. Buy one at Rosa's car lot." :
        "You need a driver's license and a car before you can take jobs."));
    } else {
      out.push(h("p", { class: "status" }, "You have " + money(s.money) + ". Pay depends on your driving score."));
      s.jobs.forEach((j, i) => {
        const v = jobVehicle(j);
        const share = v.id === "company" ? RR_DATA.prices.companyShare : 1;
        const pay = Math.round(j.pay * (v.payBonus || 1) * share);
        out.push(h("h2", {}, j.what + " to " + j.to));
        out.push(para(j.miles + " miles. Pays up to " + money(pay) + ". You'll drive " +
          (v.id === "company" ? "Ray's company truck and keep half the pay." : "your " + v.name + ".")));
        out.push(h("div", { class: "menu" }, btn("Take this job: " + j.what, () => takeJob(i))));
      });
      out.push(h("div", { class: "menu" }, btn("Look for different jobs", () => { makeJobs(); jobsScreen(); })));
    }
    out.push(h("div", { class: "menu" }, UI.backButton("Back to town", goTown)));
    return out;
  }, goTown);
}

function jobVehicle(j) {
  const s = Save.state;
  if (j.kind === "car") return vehicleById(s.activeCar || s.owned.find(id => vehicleById(id).kind === "car"));
  const own = s.activeTruck || s.owned.find(id => vehicleById(id).kind === "truck");
  return own ? vehicleById(own) : RR_DATA.companyTruck;
}

function takeJob(i) {
  const s = Save.state;
  const j = s.jobs[i];
  const v = jobVehicle(j);
  const company = v.id === "company";
  startDrive({ vehicle: v, route: makeRoute(j.kind, j.miles, { dest: j.to }), mode: "job",
    title: j.what,
    intro: (j.kind === "car" ? "The " + v.name + " is parked outside. " : "The " + v.name + " is hooked up and loaded at the Ray's Hauling yard. ") +
      j.what + " to " + j.to + ".",
    onFinish: r => {
      let pay = 0, repair = 0;
      if (r.completed) {
        pay = Math.round(j.pay * (v.payBonus || 1) * (company ? RR_DATA.prices.companyShare : 1) * r.score / 100);
        if (r.crashed) repair = j.kind === "car" ? 150 : 600;
        s.money += pay - repair;
        s.stats.earned += pay;
        if (j.kind === "car") { s.stats.carJobs++; Achievements.award("firstJob"); }
        else {
          s.stats.truckJobs++; Achievements.award("firstHaul");
          if (!company) s.stats.ownTruckHauls++;
        }
        // A new job of the same kind takes its place on the board.
        s.jobs.splice(i, 1, newJob(j.kind, s.jobs.map(x => x.what)));
        Sound.play("cash");
      }
      Achievements.check();
      Save.write();
      resultScreen(r.completed ? "Job done" : "Job abandoned", r.completed ? [
        "Your score: " + r.score + " out of 100.",
        r.issues.length ? "Notes: " + r.issues.join(" ") : "A perfect drive.",
        "You earned " + money(pay) + "." + (repair ? " Repairs cost " + money(repair) + "." : ""),
        "You now have " + money(s.money) + ".",
      ] : ["You gave up on the job. No pay this time."],
      [btn("Back to the job board", jobsScreen), btn("Back to town", goTown)], r.completed);
    } });
}

// --------------------------------------------------------------- garage
function garageScreen() {
  const s = Save.state;
  UI.show("Your garage", () => {
    const out = [];
    if (!s.owned.length) out.push(para("Your garage is empty. Visit Rosa's car lot or the truck dealer."));
    s.owned.forEach(id => {
      const v = vehicleById(id);
      const main = s.activeCar === id || s.activeTruck === id;
      const sell = Math.round(v.price * 0.6);
      out.push(h("h2", {}, v.name + (main ? ", your main " + v.kind : "")));
      out.push(para(v.about));
      out.push(h("div", { class: "menu row" },
        btn("Go for a drive in the " + v.name, () => freeDrive(v)),
        !main && btn("Make the " + v.name + " your main " + v.kind, () => {
          if (v.kind === "car") s.activeCar = id; else s.activeTruck = id;
          Save.write(); Speech.say("The " + v.name + " is now your main " + v.kind + "."); garageScreen();
        }),
        btn("Sell the " + v.name + " for " + money(sell), () => confirmSell(v, sell))));
    });
    out.push(h("div", { class: "menu" }, UI.backButton("Back to town", goTown)));
    return out;
  }, goTown);
}

function confirmSell(v, price) {
  UI.show("Sell the " + v.name + "?", () => [
    para("You'll get " + money(price) + "."),
    h("div", { class: "menu" },
      btn("Yes, sell it", () => {
        const s = Save.state;
        s.owned = s.owned.filter(id => id !== v.id);
        s.testDriven = s.testDriven.filter(id => id !== v.id);
        if (s.activeCar === v.id) s.activeCar = s.owned.find(id => vehicleById(id).kind === "car") || null;
        if (s.activeTruck === v.id) s.activeTruck = s.owned.find(id => vehicleById(id).kind === "truck") || null;
        s.money += price;
        s.jobs = [];
        Save.write();
        Sound.play("cash");
        Speech.say("Sold for " + money(price) + ".");
        garageScreen();
      }),
      btn("No, keep it", garageScreen)),
  ], garageScreen);
}

function freeDrive(v) {
  startDrive({ vehicle: v, route: makeRoute(v.kind, 2, { dest: "home" }), mode: "free",
    title: "Drive: " + v.name,
    intro: "Your " + v.name + " is parked outside. Take it for a spin around Cedar Falls and come home.",
    onFinish: r => resultScreen(r.completed ? "Home again" : "Drive ended", [
      r.completed ? "A nice drive. Your score would have been " + r.score + "." : "You stopped driving.",
    ], [btn("Back to the garage", garageScreen), btn("Back to town", goTown)]) });
}

// ------------------------------------------------------------- results
function resultScreen(title, lines, buttons, good) {
  if (good === true) Sound.play("success");
  if (good === false) Sound.play("fail");
  UI.show(title, () => [
    ...lines.filter(Boolean).map(para),
    h("div", { class: "menu" }, buttons),
  ], goTown);
}

// ------------------------------------------------------------- driving
function startDrive(opts) {
  if (UI.drive) UI.drive.stop();
  const d = new Drive(opts);
  UI.drive = d;
  const finish = opts.onFinish;
  d.o.onFinish = r => { UI.drive = null; finish(r); };
  driveScreen(d, true);
  d.start();
}

function driveScreen(d, first) {
  UI.show(d.o.title, () => {
    const dash = h("div", { class: "dash", "aria-hidden": "true" },
      h("div", { class: "speed" }, h("span", { id: "dash-speed" }, "0"), " mph"),
      h("div", {}, "Limit ", h("span", { id: "dash-limit" }, "25")),
      h("div", {}, "Gear ", h("span", { id: "dash-gear" }, "P")),
      h("div", { id: "dash-lane" }, ""),
      h("div", { id: "dash-score" }, ""));
    const getIn = btn("Get in", () => { d.toggleInside(); refresh(); });
    const belt = btn("Seat belt", () => { d.toggleBelt(); refresh(); });
    const eng = btn("Start engine", () => { d.toggleEngine(); refresh(); });
    const gears = ["P", "R", "D"].map(g => btn(d.gearName(g), () => { d.shift(g); refresh(); }, { pressed: d.gear === g, class: "gear" }));
    function refresh() {
      getIn.textContent = d.inside ? "Get out" : "Get in";
      belt.textContent = d.belt ? "Unbuckle seat belt" : "Buckle seat belt";
      eng.textContent = d.engine ? "Turn off engine" : "Start engine";
      gears.forEach((b, i) => b.setAttribute("aria-pressed", String(d.gear === ["P", "R", "D"][i])));
    }
    d.refresh = refresh;
    refresh();
    const pad = h("section", { class: "controls", role: "application", "aria-label": "Driving controls",
      "aria-describedby": "drive-keys" },
      h("div", { role: "group", "aria-label": "Pedals", class: "pedals" },
        btn("Gas", () => d.pressGas(), { silent: true, class: "pedal gas" }),
        btn("Brake", () => d.pressBrake(), { silent: true, class: "pedal brake" }),
        btn("Full stop", () => d.fullStop(), { silent: true, class: "pedal" })),
      h("div", { role: "group", "aria-label": "Steering", class: "steer" },
        btn("Steer left", () => d.steer(-1), { silent: true }),
        btn("Steer right", () => d.steer(1), { silent: true }),
        btn("Left signal", () => d.setSignal(-1), { silent: true }),
        btn("Right signal", () => d.setSignal(1), { silent: true })),
      h("div", { role: "group", "aria-label": "Vehicle", class: "vehicle" },
        getIn, belt, eng, ...gears,
        btn("Horn", () => d.horn(), { silent: true })),
      h("div", { role: "group", "aria-label": "Information", class: "info" },
        btn("Status", () => d.status(), { silent: true }),
        btn("What's next", () => d.next(), { silent: true }),
        btn("Repeat", () => Speech.repeat(), { silent: true }),
        btn("Pause", () => pauseScreen(d))));
    return [
      dash, pad,
      h("p", { id: "drive-keys", class: Platform.touch ? "sr-only" : "small" }, KEY_HELP),
      h("h2", {}, "Recent messages"),
      h("ol", { id: "message-log", class: "log" }),
    ];
  }, () => pauseScreen(d));
  document.body.classList.add("driving");
  if (first) setTimeout(() => Speech.say(d.o.intro + (d.o.tutorial ? "" :
    " Press Get in" + (Platform.touch ? "" : ", or the G key,") + " to get in.")), 600);
  if (d.dashTimer) clearInterval(d.dashTimer);
  d.dashTimer = setInterval(() => {
    if (UI.drive !== d) { clearInterval(d.dashTimer); document.body.classList.remove("driving"); return; }
    const q = id => document.getElementById(id);
    if (!q("dash-speed")) return;
    q("dash-speed").textContent = Math.round(d.speed);
    q("dash-limit").textContent = d.limit;
    q("dash-gear").textContent = d.gear;
    q("dash-lane").textContent = d.laneWords();
    q("dash-score").textContent = d.o.mode === "free" ? "" : "Score " + d.score;
    if (d.refresh) d.refresh();
  }, 250);
}

const KEY_HELP = "Keys: Arrow keys walk around outside; inside: Up arrow gas, Down arrow brake, X full stop, Left and Right arrows steer, " +
  "Z left signal, C right signal, G get in or out, U seat belt, E engine, P park, R reverse, D drive, " +
  "H horn, S status, N what's next, A repeat, Escape pause.";

function pauseScreen(d) {
  d.pause(true);
  UI.show("Paused", () => [
    para(d.o.title + "."),
    d.o.tutorial && para("Lesson step: press Resume, then Repeat to hear the instructor's last words."),
    h("div", { class: "menu" },
      btn("Resume driving", () => { driveScreen(d, false); d.pause(false); Speech.say("Resumed. " + (d.inside ? Math.round(d.speed) + " miles per hour." : "")); }),
      btn("Hear the status", () => d.status()),
      btn("How to play", () => helpScreen(() => pauseScreen(d))),
      btn("Settings", () => settingsScreen(() => pauseScreen(d))),
      btn(d.o.mode === "job" ? "Give up this job" : "Stop this drive", () => {
        document.body.classList.remove("driving");
        d.abandon();
      })),
  ], () => { driveScreen(d, false); d.pause(false); });
}

// Keys on the driving screen.
document.addEventListener("keydown", e => {
  const d = UI.drive;
  if (e.key === "Escape") {
    if (UI.back()) e.preventDefault();
    return;
  }
  if (!d || d.paused || !document.querySelector(".controls")) return;
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const map = {
    ArrowUp: () => d.pressGas(), ArrowDown: () => d.pressBrake(),
    ArrowLeft: () => d.steer(-1), ArrowRight: () => d.steer(1),
    x: () => d.fullStop(), z: () => d.setSignal(-1), c: () => d.setSignal(1),
    g: () => d.toggleInside(), u: () => d.toggleBelt(), e: () => d.toggleEngine(),
    p: () => d.shift("P"), r: () => d.shift("R"), d: () => d.shift("D"),
    h: () => d.horn(), s: () => d.status(), n: () => d.next(), a: () => Speech.repeat(),
  };
  if (map[k]) {
    e.preventDefault();
    Sound.unlock();
    map[k]();
    if (d.refresh) d.refresh();
  }
});

// -------------------------------------------------------- achievements
function achievementsScreen() {
  const s = Save.state;
  const all = RR_DATA.achievements;
  const got = all.filter(a => s.achievements[a.id]).length;
  UI.show("Achievements", () => [
    para("You have unlocked " + got + " of " + all.length + "."),
    h("ul", { class: "achievements" }, all.map(a => h("li", {},
      s.achievements[a.id] ? h("strong", {}, "Unlocked: " + a.name + ". ") : "Locked: " + a.name + ". ",
      a.about + (s.achievements[a.id] ? " Earned " + s.achievements[a.id] + "." : "")))),
    h("div", { class: "menu" }, UI.backButton("Back to town", goTown)),
  ], goTown);
}

// -------------------------------------------------------------- settings
function radioGroup(legend, key, choices, note) {
  const name = "set-" + key;
  return h("fieldset", {},
    h("legend", {}, legend),
    choices.map(([value, label]) => h("label", { class: "choice" },
      h("input", { type: "radio", name, value, checked: Settings.get(key) === value,
        onchange: () => {
          Settings.set(key, value);
          if (key === "orientation") {
            const ok = Platform.setOrientation(value);
            Speech.say(ok ? label + "." : "This device doesn't let the game lock rotation.");
          }
        } }),
      " ", label)),
    note && h("p", { class: "small" }, note));
}

function slider(label, key) {
  const id = "set-" + key;
  const input = h("input", { type: "range", id, min: "0", max: "100", step: "10", value: String(Settings.get(key)),
    "aria-valuetext": Settings.get(key) + " percent" });
  input.addEventListener("input", () => {
    Settings.set(key, Number(input.value));
    input.setAttribute("aria-valuetext", input.value + " percent");
    Sound.play(key === "engineVolume" ? "horn_car" : "click");
  });
  return h("div", { class: "slider" }, h("label", { for: id }, label), input);
}

function settingsScreen(back) {
  let orientNote = null;
  if (Platform.isApple) orientNote = "iPhone and iPad don't let web games lock the screen. Use the rotation lock in Control Center.";
  else if (!Platform.canLockOrientation()) orientNote = "This works on phones and tablets. On a computer it does nothing.";
  UI.show("Settings", () => [
    radioGroup("Screen direction", "orientation",
      [["auto", "Turn with the device"], ["portrait", "Portrait, tall"], ["landscape", "Landscape, wide"]], orientNote),
    slider("Sound volume", "volume"),
    slider("Engine and road volume", "engineVolume"),
    radioGroup("Who reads the game's messages", "voice",
      [["reader", "My screen reader (Linda, TalkBack or VoiceOver)"], ["builtin", "The game's own voice, for playing without a screen reader"],
        ["both", "Both"]]),
    radioGroup("Steering", "steering",
      [["assisted", "Assisted: curves push gently and lane assist helps"], ["normal", "Normal: curves push harder, no lane assist"]]),
    radioGroup("Instructor hints", "hints", [["full", "Full hints"], ["short", "Short messages"]]),
    h("label", { class: "choice" }, h("input", { type: "checkbox", checked: Settings.get("vibrate"),
      onchange: e => Settings.set("vibrate", e.target.checked) }), " Vibrate on warnings, on phones"),
    h("div", { class: "menu" },
      btn("Test the sound", () => Sound.play("horn_car")),
      Save.hasGame() && btn("Erase my saved game", () => UI.show("Erase your saved game?", () => [
        para("This can't be undone."),
        h("div", { class: "menu" },
          btn("Yes, erase it", () => { Save.erase(); Speech.say("Saved game erased."); titleScreen(); }),
          btn("No", () => settingsScreen(back))),
      ], () => settingsScreen(back))),
      UI.backButton("Done", back)),
  ], back);
}

// ----------------------------------------------------------------- help
function helpScreen(back) {
  UI.show("How to play", () => [
    h("h2", {}, "The goal"),
    para("Start with no license. Take lessons at the driving school, pass the written test and the road test, and earn your driver's license. Buy a car, do delivery jobs, then earn your CDL and drive trucks for Uncle Ray. Every vehicle must be test driven before you can buy it."),
    h("h2", {}, "Driving"),
    para("Every drive starts outside the vehicle. Get in, buckle your seat belt, and start the engine. Hold the brake, shift into Drive, and press Gas."),
    para("Gas and Brake work in steps. Each press of Gas gives more gas, up to full. Pressing Brake first takes your foot off the gas, then each press brakes harder. Pressing Gas while braking lets go of the brake. With no pedal pressed, the car creeps forward slowly, like a real automatic."),
    para("Listen for the rumble strip. A rumble on your left or right means you're drifting off the road. Steer the other way. In curves, steer into the curve."),
    para("The game tells you about stop signs, lights, turns and your destination. Stop fully at stop signs, crosswalks and red lights. Signal before every turn and slow to 15, or 12 in a truck. At your destination, stop, shift into Park, turn off the engine and get out."),
    para("Press Status any time to hear your speed, the limit, your gear and your lane. Press What's next to hear what's coming. Recent messages are listed under the controls."),
    h("h2", {}, "Keys on a computer"),
    para(KEY_HELP),
    para("With Linda, the driving controls switch to focus mode on their own, so the keys reach the game. Press Escape to pause."),
    h("h2", {}, "On a phone or tablet"),
    para("With TalkBack or VoiceOver, swipe to a control and double tap it. Gas, Brake and Steer can be pressed again and again. In Settings you can lock the screen to portrait or landscape on Android."),
    h("h2", {}, "Scoring"),
    para("Drives start at 100 points. Speeding, running stop signs or red lights, missed signals, following too closely and leaving the road cost points. Road tests need 80 to pass. Job pay goes up with your score."),
    h("div", { class: "menu" }, UI.backButton("Back", back)),
  ], back);
}

function creditsScreen() {
  UI.show("Credits", () => [
    para("Road Ready, version " + RR_VERSION + "."),
    para("Made for Sona, the accessible desktop for blind users, and for Android with TalkBack."),
    para("All sounds were made from scratch for this game with the sox sound tool, and are free to share."),
    para("This is the first step of the game. More chapters, vehicles and places are coming."),
    h("div", { class: "menu" }, UI.backButton("Back", titleScreen)),
  ], titleScreen);
}
