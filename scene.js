(function () {
  "use strict";

  window.createRickshawScene = function (canvas) {
    const c = canvas.getContext("2d");
    let w, h, horizon, roadWidth, backdrop, ratio;
    const palette = ["#f85aa6", "#ffc467", "#56ead6"];

    function box(x, y, width, height, fill, radius = 0) {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x, y, width, height, radius);
      c.fill();
    }

    function shape(fill, ...points) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.closePath();
      c.fill();
    }

    function oval(x, y, rx, ry, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
    }

    function gradient(y1, y2, ...colors) {
      const paint = c.createLinearGradient(0, y1, 0, y2);
      colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
      return paint;
    }

    function scenery() {
      box(0, 0, w, h, gradient(0, horizon, "#15102f", "#321d50", "#ab4b72"));
      for (let i = 1; i <= 54; i++) {
        const y = (i * 29 % 127) * horizon / 155;
        box((i * 137.37) % w, y, i % 9 ? 1 : 2, 1, i % 3 ? "#eac3d96e" : "#fff4bcaa");
      }
      const moon = Math.min(w * 0.071, h * 0.078);
      const mx = w * 0.66, my = horizon * 0.55;
      oval(mx, my, moon * 1.23, moon * 1.23, "#ff916c31");
      oval(mx, my, moon, moon, gradient(my - moon, my + moon, "#ffd097", "#ff7c82"));
      for (let i = 1; i < 5; i++) {
        const dy = moon * i * .175;
        const span = Math.sqrt(moon * moon - dy * dy);
        box(mx - span, my + dy, span * 2, 1 + i * .45, "#9a426970");
      }
      shape("#282044", 0, horizon - 30, w*.12, horizon - 79, w*.32, horizon - 36, w*.44, horizon - 51,
        w*.55, horizon - 12, w*.78, horizon - 66, w, horizon - 30, w, horizon + 5, 0, horizon + 5);
      for (let i = 0; i < 33; i++) {
        const x = i * w / 32 - 8;
        const bw = w / 32 + 4;
        const bh = 12 + (i * 13 % 29) * (i % 5 === 0 ? 1.55 : 1);
        box(x, horizon - bh, bw, bh + 4, i % 2 ? "#251830" : "#311d39");
        for (let floor = 8; floor < bh - 4; floor += 9) {
          if ((floor + i) % 4) box(x + 4, horizon - floor, Math.min(bw * .37, 7), 2, palette[i % 3] + "74");
        }
      }
      box(0, horizon, w, h - horizon, gradient(horizon, h, "#351c43", "#171327", "#130f23"));
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      ratio = Math.min(devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      if (!w || !h) return;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      horizon = h * 0.30;
      roadWidth = w * 0.48;
      scenery();
      backdrop = document.createElement("canvas");
      backdrop.width = canvas.width;
      backdrop.height = canvas.height;
      backdrop.getContext("2d").drawImage(canvas, 0, 0);
    }

    function project(z, lane = 1) {
      const depth = Math.pow(z, 1.65);
      const width = roadWidth * (.075 + depth * .925);
      return { x: w / 2 + (lane - 1) * width * .6667, y: horizon + (h - horizon) * depth * .82, width };
    }

    function stripe(lane, start, end, width, fill) {
      const a = project(start, lane), b = project(end, lane);
      shape(fill, a.x - a.width * width, a.y, a.x + a.width * width, a.y,
        b.x + b.width * width, b.y, b.x - b.width * width, b.y);
    }

    function road(distance) {
      const a = project(0), b = project(1.17);
      shape(gradient(horizon, h, "#3f2951", "#221f39", "#1f2034"),
        a.x - a.width, a.y, a.x + a.width, a.y, b.x + b.width, b.y, b.x - b.width, b.y);
      for (const side of [-.5, 2.5]) {
        stripe(side, 0, 1.17, .025, "#a43d8261");
        stripe(side, 0, 1.17, .009, "#ff75ae");
      }
      const offset = distance % .145;
      for (let z = offset; z < 1.17; z += .145) {
        stripe(.5, z, z + .052, .005, "#c6aed879");
        stripe(1.5, z, z + .052, .005, "#c6aed879");
      }
      const phase = distance % .27;
      for (let z = phase; z < 1.12; z += .27) {
        for (const side of [-.77, 2.77]) {
          const p = project(z, side);
          const height = 12 + z * h * .45;
          const light = side < 1 ? "#fc81b8" : "#82ffeb";
          box(p.x, p.y - height, 1 + z * 2, height, "#6a537b");
          const lamp = Math.max(2, z * 7);
          oval(p.x, p.y - height, lamp * 1.75, lamp, light + "31");
          box(p.x - lamp, p.y - height, lamp * 2, Math.max(1, z * 2), light, 1);
        }
      }
      for (const [lane, label, color] of [[-1.02, "CHAI", "#ff96bf"], [3.04, "NH 48", "#78ffe4"]]) {
        const z = .35 + (distance % .62) * .7;
        const p = project(z, lane);
        const size = Math.max(9, z * Math.min(23, w * .045));
        box(p.x - 1, p.y - size * 2.2, 2, size * 2.2, "#654c77");
        box(p.x - size * 1.45, p.y - size * 2.8, size * 2.9, size * 1.45, color, 3);
        box(p.x - size * 1.39, p.y - size * 2.74, size * 2.78, size * 1.33, "#221630", 2);
        c.fillStyle = color;
        c.textAlign = "center";
        c.font = `800 ${size * .66}px system-ui`;
        c.fillText(label, p.x, p.y - size * 1.83);
      }
    }

    function beam(x, y, size, boost) {
      const length = Math.min(h * .53, size * 4.4);
      shape(gradient(y - length, y, "#fff2a000", boost ? "#a5ffe250" : "#fff2a04a"),
        x - size * .25, y, x - size * 1.8, y - length, x + size * 1.8, y - length, x + size * .25, y);
    }

    function rickshaw(shield, boost, steer) {
      if (shield) {
        oval(0, -29, 43, 50, "#62ffd329");
        c.strokeStyle = "#74ffe4ad";
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.rotate(steer * .105);
      oval(0, 1, 38, 10, "#0c0b1abf");
      if (boost) oval(0, 1, 32, 5, "#72ffe28a");
      box(-30, -22, 13, 25, "#131323", 4);
      box(17, -22, 13, 25, "#131323", 4);
      shape("#e7cb37", -33, -23, -28, -54, -20, -66, 20, -66, 28, -54, 33, -23);
      box(-30, -47, 60, 35, gradient(-47, -12, "#79be39", "#16795c"), 7);
      box(-24, -54, 48, 23, "#163138", 5);
      box(-22, -52, 44, 4, "#596d57", 2);
      box(-13, -46, 26, 12, "#283e40", 3);
      shape("#fbe856", -28, -53, -21, -64, 21, -64, 28, -53);
      box(-31, -32, 62, 5, "#e6d445", 2);
      box(-27, -23, 10, 5, "#ff6680", 2);
      box(17, -23, 10, 5, "#ff6680", 2);
      box(-11, -22, 22, 8, "#fff0a0", 2);
      c.fillStyle = "#2a2831";
      c.font = "800 5px monospace";
      c.textAlign = "center";
      c.fillText("AUTO", 0, -16);
      box(-32, -13, 64, 5, "#b7d449", 2);
    }

    function obstacle(kind) {
      if (kind === "pothole") {
        oval(0, 0, 31, 9, "#ef9c82");
        oval(0, 0, 28, 7, "#0e0a19");
        oval(-7, 2, 13, 2.4, "#553756");
      } else if (kind === "barricade") {
        box(-24, -15, 6, 20, "#a86455", 1);
        box(18, -15, 6, 20, "#a86455", 1);
        box(-34, -29, 68, 19, "#ffb45f", 3);
        for (let x = -28; x <= 20; x += 16) {
          shape("#633143", x, -11, x + 9, -11, x + 17, -28, x + 8, -28);
        }
        oval(-25, -32, 3.5, 3.5, "#ff677b");
        oval(25, -32, 3.5, 3.5, "#ff677b");
      } else {
        oval(0, 0, 36, 8, "#10101dbb");
        box(-29, -18, 11, 20, "#12121f", 3);
        box(18, -18, 11, 20, "#12121f", 3);
        box(-35, -82, 70, 77, gradient(-82, -5, "#eaa68f", "#9b4b70", "#5e305e"), 9);
        box(-29, -71, 58, 28, "#151a31", 4);
        shape("#3c3e60", -27, -68, 1, -68, -19, -46, -27, -46);
        box(-35, -38, 70, 4, "#f6d58b");
        box(-28, -25, 11, 6, "#ff587b", 2);
        box(17, -25, 11, 6, "#ff587b", 2);
        box(-12, -14, 24, 4, "#ffeeb0", 1);
      }
    }

    function pickup(kind) {
      if (kind === "coin") {
        oval(0, -23, 23, 23, "#ffcf5337");
        oval(0, -23, 15, 15, "#ffd05a");
        oval(0, -23, 11, 11, "#e58a36");
        c.fillStyle = "#fff6be";
        c.font = "bold 18px system-ui";
        c.textAlign = "center";
        c.fillText("₹", 0, -17);
      } else {
        oval(0, -22, 25, 27, "#80ffd044");
        oval(13, -24, 8, 7, "#fff1b3");
        oval(13, -24, 4, 4, "#263c3b");
        shape("#ffd6a1", -15, -32, 15, -32, 11, -11, -10, -11);
        oval(0, -32, 15, 4.5, "#9b533c");
        oval(0, -32, 11, 2, "#e6a26e");
        c.strokeStyle = "#ffead0";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-3, -40);
        c.bezierCurveTo(-12, -45, 8, -48, 0, -54);
        c.stroke();
      }
    }

    function draw(state, time) {
      if (!backdrop) return;
      c.drawImage(backdrop, 0, 0, w, h);
      road(state.distance);
      const player = project(1, state.position);
      const size = Math.min(player.width * .25, 92, h * .142);
      beam(player.x, player.y - size * .24, size, state.boost);
      const items = [...state.entities].sort((a, b) => a.z - b.z);

      function drawItem(item) {
        const p = project(item.z, item.lane);
        const scale = size / 72 * (.16 + item.z * .84);
        const floats = item.kind === "coin" || item.kind === "chai";
        c.save();
        c.translate(p.x, p.y + (floats ? Math.sin(time * 5 + item.z) * 3 * scale : 0));
        c.scale(scale, scale);
        if (floats) pickup(item.kind);
        else obstacle(item.kind);
        c.restore();
      }

      items.filter(item => item.z <= 1).forEach(drawItem);
      c.save();
      c.translate(player.x, player.y);
      c.scale(size / 72, size / 72);
      rickshaw(state.shield, state.boost, state.lane - state.position);
      c.restore();
      items.filter(item => item.z > 1).forEach(drawItem);
    }

    return { resize, draw };
  };
})();
