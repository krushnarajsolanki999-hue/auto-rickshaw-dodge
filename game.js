(function () {
  "use strict";

  const get = id => document.getElementById(id);
  const canvas = get("road");
  const game = RickshawGame.create();
  const scene = createRickshawScene(canvas);
  const fareFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  const money = value => "₹" + fareFormat.format(Math.floor(value));
  const storageKey = "auto-rickshaw-dodge.best";
  const audio = new AudioEngine();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let fx = createRideFX(motion.matches);
  let mode = "ready", best = 0, savedBest = 0, muted = false;
  let previousTime, accumulator = 0, gesture;
  const frameStep = 1 / 120;
  const buffered = [];
  const biomes = ["Mumbai", "Konkan", "Ghats"];
  const metres = () => Math.floor(game.state.distance * 50);
  const region = () => Math.floor(metres() / 500) % biomes.length;

  try {
    const saved = Number(localStorage.getItem(storageKey));
    if (Number.isFinite(saved) && saved > 0) best = savedBest = Math.floor(saved);
  } catch { /* Local storage can be unavailable in private or embedded contexts. */ }

  function saveBest() {
    if (best <= savedBest) return;
    try {
      const stored = Number(localStorage.getItem(storageKey));
      best = Math.max(best, Number.isFinite(stored) ? Math.floor(stored) : 0);
      localStorage.setItem(storageKey, String(best));
    } catch { /* The session best still works without storage. */ }
    savedBest = best;
  }

  function write(id, value) {
    const node = get(id);
    if (node.textContent !== value) node.textContent = value;
  }

  function hud() {
    const state = game.state;
    best = Math.max(best, Math.floor(state.fare));
    write("fare", money(state.fare));
    write("best", money(best));
    write("hired", { ready: "VACANT", running: "HIRED", paused: "PAUSED",
      dying: "STOPPED", over: "VACANT" }[mode]);
    write("distance", metres() + " m");
    write("biome", biomes[region()]);
    write("streak", "Streak ×" + state.streak);
    get("chai").value = state.boost;
    write("shield", state.shield ? "Shield on" : "No shield");
  }

  function receipt() {
    const state = game.state;
    const coins = state.coins * 25;
    const near = state.nearMisses * 15;
    write("baseFare", money(Math.floor(state.fare) - coins - near));
    write("coinFare", money(coins));
    write("nearFare", money(near));
    write("maxStreak", "×" + state.maxStreak);
    write("receiptBest", money(best));
    write("receiptBiome", biomes[region()]);
    write("totalFare", money(state.fare));
  }

  function setMode(next) {
    const active = document.activeElement;
    mode = next;
    previousTime = undefined;
    accumulator = 0;
    gesture = null;
    const running = next === "running";
    const paused = next === "paused";
    const over = next === "over";
    get("overlay").hidden = running || next === "dying";
    get("overlay").dataset.mode = next;
    get("panel").hidden = over;
    get("receipt").hidden = !over;
    get("pause").disabled = !running && !paused;
    write("pause", paused ? "Resume" : "Pause");
    get("restart").disabled = next === "ready" || next === "dying";
    get("left").disabled = get("right").disabled = !running;
    hud();
    if (paused) {
      write("title", "Ride paused");
      write("message", "Current fare " + money(game.state.fare));
      write("play", "Resume ride");
    } else if (over) {
      receipt();
      write("play", "Ride again");
    }
    if (running && active === get("play")) get("pause").focus({ preventScroll: true });
    if (over || (paused && active !== get("pause"))) get("play").focus({ preventScroll: true });
    if (next !== "dying") audio.setActive(running);
  }

  function start() {
    saveBest();
    audio.reset();
    game.reset();
    fx = createRideFX(motion.matches);
    buffered.length = 0;
    setMode("running");
  }

  function play() {
    if (mode === "paused") setMode("running");
    else if (mode === "ready" || mode === "over") start();
  }

  function togglePause() {
    if (mode === "running") {
      saveBest();
      setMode("paused");
    } else if (mode === "paused") play();
  }

  function steer(direction) {
    if (mode !== "running") return;
    if (fx.hitstop > 0) buffered.push(direction);
    else game.move(direction);
  }

  function handleEvent(event, side) {
    const state = game.state;
    audio.play(event, side, state.coinStreak);
    fx.trigger(event, side, state.streak);
    if (event === "crash") {
      setMode("dying");
      saveBest();
    }
  }

  get("play").addEventListener("click", play);
  get("pause").addEventListener("click", togglePause);
  get("restart").addEventListener("click", start);
  get("left").addEventListener("click", () => steer(-1));
  get("right").addEventListener("click", () => steer(1));
  get("mute").addEventListener("click", event => {
    muted = !muted;
    audio.setMuted(muted);
    event.currentTarget.textContent = muted ? "Sound off" : "Sound on";
    event.currentTarget.setAttribute("aria-pressed", String(muted));
  });

  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    switch (event.key.toLowerCase()) {
      case "arrowleft": case "a": event.preventDefault(); steer(-1); break;
      case "arrowright": case "d": event.preventDefault(); steer(1); break;
      case "escape": case "p": togglePause(); break;
      case "r": if (mode !== "ready" && mode !== "dying") start(); break;
      case "h": if (mode === "running") audio.play("horn"); break;
    }
  });

  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || mode !== "running") return;
    canvas.setPointerCapture(event.pointerId);
    gesture = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  canvas.addEventListener("pointerup", event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) >= 22 && Math.abs(dx) > Math.abs(dy)) steer(Math.sign(dx));
    else if (Math.hypot(dx, dy) < 16) {
      const bounds = canvas.getBoundingClientRect();
      steer(event.clientX < bounds.left + bounds.width / 2 ? -1 : 1);
    }
  });
  canvas.addEventListener("lostpointercapture", () => { gesture = null; });
  document.addEventListener("visibilitychange", () => {
    previousTime = undefined;
    if (document.hidden && mode === "running") togglePause();
    if (document.hidden && mode === "dying") setMode("over");
  });
  window.addEventListener("pagehide", saveBest);
  motion.addEventListener("change", () => {
    fx.reduced = motion.matches;
    if (fx.reduced) {
      fx.particles.length = 0;
      fx.flash = 0;
    }
  });
  new ResizeObserver(scene.resize).observe(canvas);

  function advance(dt) {
    // Keep wall-clock effects independent of the fixed simulation clock.
    while (dt > 0 && (mode === "running" || mode === "dying")) {
      const slice = Math.min(dt, frameStep);
      dt -= slice;
      accumulator += fx.advance(slice, game.state.dead);
      if (mode === "dying") {
        if (fx.death >= .65) setMode("over");
        continue;
      }
      if (fx.hitstop) continue;
      if (buffered.length) {
        for (const direction of buffered) game.move(direction);
        buffered.length = 0;
      }
      while (accumulator >= frameStep && mode === "running" && !fx.hitstop) {
        accumulator -= frameStep;
        game.step(frameStep, handleEvent);
        fx.animate(game.state, frameStep);
      }
    }
  }

  function frame(now) {
    const dt = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, .05);
    previousTime = now;
    if (!document.hidden && (mode === "running" || mode === "dying")) {
      advance(dt);
      if (mode === "running") {
        hud();
        audio.update(game.state.speed, game.state.boost);
      }
    }
    const clock = mode === "ready" ? now / 1000 : game.state.seconds;
    scene.draw(game.state, clock, fx, region());
    if (fx.flash && (mode === "running" || mode === "dying")) fx.flash--;
    requestAnimationFrame(frame);
  }

  scene.resize();
  hud();
  requestAnimationFrame(frame);
})();
