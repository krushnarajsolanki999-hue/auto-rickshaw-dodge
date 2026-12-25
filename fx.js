(function () {
  "use strict";

  const tau = 2 * Math.PI;
  const limit = (value, max) => Math.max(-max, Math.min(value, max));

  // Second-order response with both velocity and position evaluated at t + dt.
  function spring(f, damping, response) {
    const omega = tau * f;
    const stiffness = omega * omega;
    const drag = 2 * damping * omega;
    let previous = 0;
    return {
      value: 0, velocity: 0,
      step(target, dt) {
        const drive = response * damping * omega * (target - previous);
        this.velocity = (this.velocity + dt * stiffness * (target - this.value) + drive)
          / (1 + dt * drag + dt * dt * stiffness);
        this.value += dt * this.velocity;
        previous = target;
        return this.value;
      },
    };
  }

  window.createRideFX = function (reduced) {
    const roll = spring(3.2, .45, 1.3);
    const squat = spring(4.5, .55, 1.5);
    const jounce = spring(5, .38, 0);
    const tassel = spring(2.1, .22, 0);
    const bank = spring(2.4, .85, .2);
    const pull = spring(3, .90, 0);
    let phase = 0, slow = 0, kick = 0, elapsed = 0;
    const fx = {
      reduced, hitstop: 0, flash: 0, trauma: 0, death: 0, desaturation: 0,
      roll: 0, squat: 0, jounce: 0, tassel: 0, vibration: 0,
      bank: 0, fov: 0, dx: 0, dy: 0, angle: 0, particles: [], popups: [],
      trigger, advance, animate,
    };

    function burst(kind, side) {
      const spark = kind === "near";
      const colors = spark ? ["#fff9ab", "#ffad32", "#fffceb"]
        : kind === "shield" ? ["#63ffc4", "#cffff5", "#36cfff"]
          : ["#ff703f", "#ffd441", "#54e0a7", "#ff66ae"];
      const count = spark ? 13 : 26;
      for (let i = 0; i < count; i++) {
        const angle = spark ? -.7 + Math.random() * 1.5 : i * tau / count;
        const speed = 70 + Math.random() * 145;
        fx.particles.push({
          x: spark ? side * 29 : 0, y: -27,
          vx: spark ? side * (22 + speed * .24) : Math.cos(angle) * speed,
          vy: spark ? speed * Math.sin(angle) - 45 : Math.sin(angle) * speed - 80,
          age: 0, life: .24 + Math.random() * .36, spin: angle * 3, spark,
          color: colors[i % colors.length],
        });
      }
    }

    function trigger(event, side, streak) {
      const labels = {
        coin: "+₹25  COIN", near: "+₹15  NEAR MISS ×" + streak,
        chai: "CHAI  •  BOOST", shield: "SHIELD BREAK",
      };
      if (labels[event]) {
        fx.popups.unshift({ text: labels[event], age: 0, event });
        fx.popups.length = Math.min(fx.popups.length, 4);
      }
      if (event === "coin") return;
      if (event === "chai") {
        jounce.velocity = -55;
        return;
      }
      const near = event === "near";
      const crash = event === "crash";
      fx.trauma = Math.min(1, fx.trauma + (near ? .25 : crash ? 1 : .55));
      if (near) {
        slow = .3;
        kick = .02;
      } else {
        fx.hitstop = crash ? .085 : .065;
        fx.flash = fx.reduced ? 0 : crash ? 3 : 2;
        fx.vibration = 0;
        jounce.velocity = -150;
      }
      if (!fx.reduced) burst(event, side || 1);
    }

    // Hitstop and slow motion use wall time. Only the returned time advances play.
    function advance(dt, dead) {
      const frozen = Math.min(dt, fx.hitstop);
      fx.hitstop -= frozen;
      dt -= frozen;
      if (dt <= 0) return 0;
      if (dead) {
        fx.death += dt;
        fx.desaturation = Math.min(.88, fx.death * 4);
      }
      const scale = .55 + .45 * Math.max(0, 1 - slow / .18);
      slow = Math.max(0, slow - dt);
      elapsed += dt;
      fx.trauma = Math.max(0, fx.trauma - dt * 1.7);
      const power = fx.reduced ? 0 : fx.trauma ** 2;
      fx.dx = 16 * power * Math.sin(137 * elapsed);
      fx.dy = 16 * power * Math.sin(181 * elapsed + 1.3);
      fx.angle = .05 * power * Math.cos(109 * elapsed);
      for (const p of fx.particles) {
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 410 * dt;
      }
      while (fx.popups.length && fx.popups.at(-1).age >= .95) fx.popups.pop();
      for (const popup of fx.popups) popup.age += dt;
      if (fx.particles.length) fx.particles = fx.particles.filter(p => p.age < p.life);
      return dead ? 0 : dt * scale;
    }

    function animate(state, dt) {
      if (fx.reduced || fx.hitstop || state.dead) return;
      const steer = state.lane - state.position;
      const speed = Math.min(1, (state.speed - .29) / .455);
      phase = (phase + tau * (14 + 14 * speed) * dt) % tau;
      fx.vibration = .48 * Math.sin(phase);
      fx.roll = roll.step(steer * .14, dt);
      fx.squat = squat.step(state.boost ? .095 : 0, dt);
      fx.jounce = jounce.step(Math.sin(state.distance * 56) * .95, dt);
      fx.tassel = tassel.step(-fx.roll * 3 + Math.sin(phase / 9) * .09, dt);
      fx.bank = limit(bank.step(-steer * .08, dt), Math.PI / 60);
      fx.fov = pull.step(speed * .084, dt) + kick;
      kick = Math.max(0, kick - dt * .09);
    }
    return fx;
  };
})();
