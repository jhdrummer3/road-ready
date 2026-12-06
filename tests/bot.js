// A robot driver for testing. It drives UI.drive by calling the same
// functions the buttons call, and runs time faster than real life.
// Returns a promise of the drive's last state.
window.botDrive = async function botDrive(opts) {
  opts = opts || {};
  const d = UI.drive;
  if (!d) throw new Error("No drive running");
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const log = [];
  clearInterval(d.timer);          // the robot runs the clock itself
  d.toggleInside(); d.toggleBelt(); d.toggleEngine();
  d.pressBrake(); d.shift("D");
  if (d.gear !== "D") throw new Error("Could not shift into drive");

  function pedals(gas, brake) {
    if (brake > 0) {
      if (d.gas > 0) d.pressBrake();
      if (d.brake > brake) { d.pressGas(); }
      while (d.brake < brake) d.pressBrake();
    } else {
      if (d.brake > 0) d.pressGas();
      if (d.gas > gas) { d.pressBrake(); }
      while (d.gas < gas) d.pressGas();
    }
  }

  let t = 0, steerCool = 0;
  const brakeRate = d.v.brake * 2 / 3 * 1.4667;  // firm brake, feet per second squared
  while (!d.finished && t < (opts.maxSeconds || 3000)) {
    const fts = d.speed * 1.4667;
    const stopDist = fts * fts / (2 * brakeRate);
    let target = d.limit - 3;
    let mustStop = false;
    for (const e of d.events) {
      if (e.done) continue;
      const dist = e.at - d.pos;
      if (dist > 1600) break;
      if (e.type === "stop" || (e.type === "light" && e.state !== "green") || e.type === "dest") {
        if (e.type === "light" && !e.state) continue;
        if (dist < stopDist + 150 + (d.truck ? 60 : 0)) mustStop = true;
      } else if (e.type === "turn") {
        const max = d.truck ? 12 : 15;
        if (dist < 500) { target = Math.min(target, max - 4); if (d.signal !== e.dir) d.setSignal(e.dir); }
        if (dist < stopDist + 300) target = Math.min(target, max - 4);
      } else if (e.type === "curve") {
        if (dist < 400 || d.curve === e) target = Math.min(target, e.safe - 4);
      } else if (e.type === "slowcar" && e.started) {
        const gap = e.carPos - d.pos;
        if (gap < 450) target = Math.min(target, e.speed - 3);
      }
      if (mustStop) break;
    }
    if (mustStop) pedals(0, d.speed > 0.2 ? 2 : 1);
    else if (d.speed < target - 2) pedals(d.truck ? 3 : 2, 0);
    else if (d.speed > target + 1) pedals(0, 1);
    else pedals(1, 0);

    if (steerCool <= 0 && Math.abs(d.lane) > 0.2 && d.speed > 0.5) {
      d.steer(d.lane > 0 ? -1 : 1);
      steerCool = 0.4;
    }
    steerCool -= 0.1;

    if (d.arrived && d.speed < 1) {
      d.shift("P"); d.toggleEngine(); d.toggleInside();
      break;
    }
    d.tick(0.1);
    t += 0.1;
    if (Math.round(t * 10) % 50 === 0) await sleep(0);
  }
  log.push({ t: Math.round(t), score: d.score, issues: d.issues, finished: d.finished, pos: Math.round(d.pos), length: d.route.length });
  return log[0];
};

// Answer the question on screen. right: answer correctly or not.
window.botAnswer = function botAnswer(right) {
  const q = document.querySelector(".question").textContent;
  const all = RR_DATA.carTest.concat(RR_DATA.cdlTest, RR_DATA.pretrip);
  const item = all.find(x => x.q === q);
  const want = right ? item.a[item.c] : item.a.find((a, i) => i !== item.c);
  const b = [...document.querySelectorAll("button")].find(b => b.textContent === want);
  b.click();
};
