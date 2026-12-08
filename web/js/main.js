// Road Ready: start the game.
"use strict";

const RR_VERSION = "1.1";

Settings.load();
Platform.setOrientation(Settings.get("orientation"));

// Sound may only start after the first press or key.
["pointerdown", "keydown", "touchstart", "click"].forEach(ev =>
  document.addEventListener(ev, () => Sound.unlock(), { passive: true }));

// Pause the drive if the app goes to the background or the window is hidden.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && UI.drive && !UI.drive.paused) pauseScreen(UI.drive);
});

// The Android app calls this for the Back button. False means "close the app".
window.RR_back = () => UI.back();

// On the web (iPhone, iPad and others) keep a copy so the game works offline.
if ("serviceWorker" in navigator && Platform.name === "web" && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

Save.syncFromDisk().then(titleScreen);
