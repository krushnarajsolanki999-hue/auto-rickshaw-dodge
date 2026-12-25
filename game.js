(function () {
  "use strict";

  const get = id => document.getElementById(id);
  const canvas = get("road");
  const game = RickshawGame.create();
  const scene = createRickshawScene(canvas);
  const fareFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  const money = value => "₹" + fareFormat.format(Math.floor(value));
  const storageKey = "auto-rickshaw-dodge.best";
  const notice = get("notice");
  let mode = "ready", best = 0, savedBest = 0, muted = false;
  let audio, master, previousTime, accumulator = 0, gesture;
  const frameStep = 1 / 120;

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

  function enableAudio() {
    if (muted) return;
    try {
      if (!audio) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        audio = new Context();
        master = audio.createGain();
        master.connect(audio.destination);
      }
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch { /* The game remains playable on devices without audio. */ }
  }

  function tone(type, start, end, duration, volume, delay = 0) {
    if (!master || muted || audio.state !== "running") return;
    const now = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + .013);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(envelope).connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + .01);
  }

  function sound(event) {
    if (event === "coin" || event === "chai") {
      tone("sine", 710, 920, .12, .15);
      tone("triangle", 990, 1330, .17, .09, .065);
    } else if (event === "crash" || event === "shield") {
      tone("sawtooth", 105, 29, .29, .15);
      tone("triangle", 160, 41, .18, .17);
    } else if (event === "horn") {
      tone("triangle", 390, 345, .16, .17);
      tone("square", 472, 420, .14, .035);
    }
  }

  function hud() {
    const state = game.state;
    best = Math.max(best, Math.floor(state.fare));
    const power = get("power");
    const effects = [];
    if (state.shield) effects.push("Chai shield");
    if (state.boost) effects.push(`Boost ${Math.ceil(state.boost)}s`);
    power.hidden = !effects.length;
    power.textContent = effects.join(" · ");
    get("fare").textContent = money(state.fare);
    get("best").textContent = money(best);
  }

  function setMode(next) {
    const active = document.activeElement;
    mode = next;
    accumulator = 0;
    const running = next === "running";
    const paused = next === "paused";
    get("overlay").hidden = running;
    get("pause").disabled = !running && !paused;
    get("pause").textContent = paused ? "Resume" : "Pause";
    get("restart").disabled = next === "ready";
    get("left").disabled = get("right").disabled = !running;
    if (next === "paused") {
      get("title").textContent = "Ride paused";
      get("message").textContent = `Current fare ${money(game.state.fare)}`;
      get("play").textContent = "Resume ride";
    } else if (next === "over") {
      get("title").textContent = "Ride over";
      get("message").textContent = `Final fare ${money(game.state.fare)} · Best ${money(best)}`;
      get("play").textContent = "Ride again";
    }
    if (running && active === get("play")) get("pause").focus();
    if (next === "over" || (paused && active !== get("pause"))) get("play").focus();
  }

  function start() {
    saveBest();
    enableAudio();
    game.reset();
    notice.replaceChildren();
    hud();
    setMode("running");
  }

  function play() {
    if (mode === "paused") {
      enableAudio();
      setMode("running");
    } else start();
  }

  function togglePause() {
    if (mode === "running") {
      saveBest();
      setMode("paused");
    } else if (mode === "paused") play();
  }

  function steer(direction) {
    if (mode !== "running") return;
    enableAudio();
    game.move(direction);
  }

  function announce(message) {
    const label = document.createElement("span");
    label.className = "pop";
    label.textContent = message;
    notice.replaceChildren(label);
    label.addEventListener("animationend", () => label.remove(), { once: true });
  }

  function handleEvents(events) {
    const messages = { near: "Near miss +₹15", coin: "Coin +₹25", chai: "Chai shield + boost", shield: "Shield absorbed the hit" };
    for (const event of events) {
      sound(event);
      if (event === "crash") {
        hud();
        saveBest();
        setMode("over");
      } else {
        announce(messages[event]);
      }
    }
  }

  get("play").addEventListener("click", play);
  get("pause").addEventListener("click", togglePause);
  get("restart").addEventListener("click", start);
  get("left").addEventListener("click", () => steer(-1));
  get("right").addEventListener("click", () => steer(1));
  get("mute").addEventListener("click", event => {
    muted = !muted;
    if (!muted) enableAudio();
    if (master) master.gain.value = muted ? 0 : 1;
    event.currentTarget.textContent = muted ? "Sound off" : "Sound on";
    event.currentTarget.setAttribute("aria-pressed", String(muted));
  });

  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    switch (event.key.toLowerCase()) {
      case "arrowleft": case "a": event.preventDefault(); steer(-1); break;
      case "arrowright": case "d": event.preventDefault(); steer(1); break;
      case "escape": case "p": togglePause(); break;
      case "r": if (mode !== "ready") start(); break;
      case "h": if (mode === "running") { enableAudio(); sound("horn"); } break;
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
    if (document.hidden && mode === "running") togglePause();
  });
  window.addEventListener("pagehide", saveBest);
  new ResizeObserver(scene.resize).observe(canvas);

  function frame(now) {
    const dt = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, .05);
    previousTime = now;
    if (mode === "running") {
      accumulator += dt;
      while (mode === "running" && accumulator >= frameStep) {
        accumulator -= frameStep;
        handleEvents(game.step(frameStep));
      }
      hud();
    }
    scene.draw(game.state, mode === "ready" ? now / 1000 : game.state.seconds);
    requestAnimationFrame(frame);
  }

  scene.resize();
  hud();
  requestAnimationFrame(frame);
})();
