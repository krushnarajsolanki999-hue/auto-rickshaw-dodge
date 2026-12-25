(function () {
  "use strict";

  window.createRickshawScene = function (canvas) {
    const renderer = createRenderer(canvas);
    const c = renderer.context;
    let w, h, horizon, roadWidth, ratio, paints, backdrops;
    const palette = ["#ff64b1", "#ffcf67", "#69ffed"];
    const skies = [
      ["#130d3c", "#552478", "#f44f82", "#ffab58"],
      ["#06183f", "#10628a", "#1dd9c1", "#ffe091"],
      ["#170d39", "#54259c", "#b75ee8", "#ff786f"],
    ];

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

    function line(color, width, x1, y1, x2, y2) {
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }

    function bridge() {
      const deck = horizon - h * .022;
      for (const side of [-1, 1]) {
        const x = w * (.5 + side * .31);
        const top = deck - horizon * .57;
        for (let i = -6; i <= 6; i++) {
          line("#ffc2be9c", .8, x, top + 5, x + i * w * .029, deck);
        }
        shape("#321c51", x - 7, deck, x - 1, top, x + 1, top, x + 7, deck, x, top + 19);
        oval(x, top, 2, 2, "#ff456d");
      }
      box(0, deck, w, 5, "#241742");
      for (let x = 0; x < w; x += 13) box(x, deck, 4, 1.5, "#ffd3ad");
    }

    function palm(x, y, scale) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      shape("#10223a", -5, 0, 2, -44, 12, -80, 5, -44, 2, 0);
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(11, -77);
        c.rotate(i * .8);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(21, -18, 38, 6);
        c.quadraticCurveTo(19, -3, 0, 0);
        c.fillStyle = "#10243c";
        c.fill();
        c.restore();
      }
      c.restore();
    }

    function scenery(index) {
      box(0, 0, w, h, gradient(0, horizon, ...skies[index]));
      for (let i = 1; i <= 94; i++) {
        const y = (i * 29 % 127) * horizon / 155;
        const x = (i * 137.37) % w;
        box(x, y, 1.5, 1.5, "#ffefc99c");
        if (i % 11 === 0) {
          box(x - 2, y, 6, 1, "#fff7dc");
          box(x, y - 3, 1, 7, "#fff7dc");
        }
      }
      const moon = Math.min(w * .09, h * .082);
      const mx = w * .77, my = horizon * .6;
      for (let i = 4; i > 0; i--) oval(mx, my, moon * (1 + i * .21), moon * (1 + i * .21), "#ffce7020");
      oval(mx, my, moon, moon, gradient(my - moon, my + moon, "#fff8ac", "#ff864a"));
      for (let i = 1; i < 5; i++) {
        const dy = moon * i * .175;
        const span = Math.sqrt(moon * moon - dy * dy);
        box(mx - span, my + dy, span * 2, 1 + i * .45, "#bf428085");
      }
      if (index === 0) {
        for (let i = 0; i < 39; i++) {
          const x = i * w / 38 - 8;
          const bw = w / 38 + 4;
          const bh = (12 + i * 13 % 30) * (i % 5 === 0 ? 1.75 : 1) * h / 545;
          box(x, horizon - bh, bw, bh + 4, i % 2 ? "#281648" : "#40204b");
          box(x, horizon - bh, bw, 1, palette[i % 3]);
          for (let floor = 7; floor < bh - 4; floor += 7) {
            if ((floor + i) % 4) box(x + 3, horizon - floor, bw * .4, 2, palette[i % 3] + "99");
          }
        }
        bridge();
      } else {
        for (let layer = 0; layer < 3; layer++) {
          c.beginPath();
          c.moveTo(0, horizon);
          for (let i = 0; i <= 40; i++) {
            const ridge = .5 + .26 * Math.sin(i * .56 + layer) + .18 * Math.cos(i * 1.37 - layer);
            c.lineTo(i * w / 40, horizon - ridge * horizon * (index === 1 ? .34 : .68) / (1 + layer * .6));
          }
          c.lineTo(w, horizon);
          c.fillStyle = ["#47297086", "#302959b0", "#161a38"][layer];
          c.fill();
        }
        if (index === 1) {
          box(0, horizon * .86, w, horizon * .15, "#16506a");
          for (let i = 0; i < 55; i++) {
            box((i * 53) % w, horizon * (.87 + i % 9 * .013), 14, 1, "#76ffe5a8");
          }
          for (const position of [.07, .16, .89, .97]) palm(w * position, horizon, h / (position < .1 ? 470 : 700));
        } else {
          for (const x of [w * .16, w * .79]) {
            for (let tier = 0; tier < 5; tier++) {
              const width = (5 - tier) * h * .007;
              const y = horizon - tier * h * .019;
              box(x - width, y - 12, 2 * width, 13, "#351840");
              box(x - width - 3, y - 12, 2 * width + 6, 2, "#ffb44e");
            }
            line("#ffba50", 1.5, x, horizon - .1 * h, x, horizon - .14 * h);
            shape("#ff7541", x, horizon - .14 * h, x + 15, horizon - .13 * h, x, horizon - .12 * h);
          }
        }
      }
      box(0, horizon, w, h - horizon, gradient(horizon, h, "#3c1a4e", "#201539", "#110d22"));
      const image = document.createElement("canvas");
      image.width = c.canvas.width;
      image.height = c.canvas.height;
      image.getContext("2d").drawImage(c.canvas, 0, 0);
      return image;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const density = Math.min(devicePixelRatio || 1, 2);
      if (w === rect.width && h === rect.height && ratio === density) return;
      ratio = density;
      w = rect.width;
      h = rect.height;
      if (!w || !h) return;
      renderer.resize(Math.round(w * ratio), Math.round(h * ratio));
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      horizon = h * .31;
      roadWidth = w * .48;
      paints = {
        asphalt: gradient(horizon, h, "#543563", "#252346", "#171831"),
        beam: gradient(-1, 0, "#ffef9600", "#fff99167"),
        turbo: gradient(-1, 0, "#66ffed00", "#75ffe59a"),
        auto: gradient(-47, -12, "#a6e32a", "#009567", "#036c51"),
        bus: gradient(-82, -5, "#ffb188", "#e14269", "#6a1f68"),
      };
      backdrops = skies.map((_, index) => scenery(index));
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
      shape(paints.asphalt,
        a.x - a.width, a.y, a.x + a.width, a.y, b.x + b.width, b.y, b.x - b.width, b.y);
      for (const side of [-.5, 2.5]) {
        stripe(side, 0, 1.17, .025, "#a43d8261");
        stripe(side, 0, 1.17, .009, "#ff75ae");
      }
      // Reflective highway curbs and inset bands of light on the asphalt.
      for (const side of [-1, 1]) {
        const edge = 1 + side * 1.5;
        const color = side < 0 ? "#ff559d" : "#46ffe2";
        stripe(edge - side * .11, 0, 1.17, .041, color + "0e");
        stripe(edge + side * .065, 0, 1.17, .027, "#17132f");
        for (let z = distance % .094; z < 1.17; z += .094) {
          stripe(edge + side * .065, z, z + .046, .026, color + "b8");
          stripe(edge + side * .075, z, z + .012, .018, "#fff1be");
        }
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
          oval(p.x, p.y - height, lamp * 3.4, lamp * 2.5, light + "10");
          oval(p.x, p.y - height, lamp * 1.75, lamp, light + "31");
          box(p.x - lamp, p.y - height, lamp * 2, Math.max(1, z * 2), light, 1);
          oval(p.x, p.y, lamp * 2.8, lamp * .64, light + "1a");
          oval(p.x, p.y, lamp * 1.4, lamp * .25, light + "42");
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

    function roadside(distance, time) {
      // Painted chai kiosks pass well outside the playable lanes.
      for (const side of [-1, 1]) {
        const z = .19 + (distance + (side > 0 ? .46 : 0)) % .94;
        const p = project(z, 1 + side * 2.83);
        const scale = Math.min(w / 530, h / 420) * (.11 + z * .95);
        if (p.x < -70 * scale || p.x > w + 70 * scale) continue;
        c.save();
        c.translate(p.x, p.y);
        c.scale(scale, scale);
        oval(0, 3, 64, 9, "#0b0b258f");
        box(-43, -57, 86, 56, "#2e163d");
        box(-39, -54, 78, 33, "#ff964a");
        box(-35, -51, 70, 26, "#632945");
        for (let i = -2; i <= 2; i++) {
          box(i * 13 - 4, -36, 8, 13, i % 2 ? "#fff1ac" : "#34e4d3", 2);
          oval(i * 13, -36, 4, 1.5, "#fff1ac");
        }
        box(-46, -25, 92, 5, "#ffce69", 2);
        box(-42, -18, 84, 16, "#c73765");
        for (let i = 0; i < 8; i++) {
          const x = i * 12 - 48;
          const color = i % 2 ? "#ff4d77" : "#ffce69";
          shape(color, x, -57, x * .81, -72, (x + 12) * .81, -72, x + 12, -57);
          oval(x + 6, -57, 6, 4, color);
        }
        for (const x of [-39, 39]) {
          const y = -47 + Math.sin(time * 3 + x) * 1.5;
          oval(x, y, 12, 12, "#ffb64736");
          oval(x, y, 4, 6, "#ffed92");
        }
        c.restore();
      }
    }

    function beam(x, y, size, boost) {
      const length = Math.min(h * .53, size * 4.4);
      c.save();
      c.translate(x, y);
      c.scale(size, length);
      for (const side of [-1, 1]) {
        const offset = side * .26;
        shape(boost ? paints.turbo : paints.beam, offset - .16, 0, offset - .86, -1,
          offset + .86, -1, offset + .16, 0);
      }
      c.restore();
    }

    function rickshaw(shield, boost, fx) {
      if (shield) {
        oval(0, -29, 43, 50, "#62ffd329");
        c.strokeStyle = "#74ffe4ad";
        c.lineWidth = 1.5;
        c.stroke();
      }
      if (!fx.reduced) {
        c.rotate(fx.roll);
        c.translate(0, fx.jounce + fx.vibration);
        c.scale(1 + fx.squat * .45, 1 - fx.squat);
      }
      oval(0, 1, 38, 10, "#0c0b1abf");
      if (boost) oval(0, 1, 32, 5, "#72ffe28a");
      box(-30, -22, 13, 25, "#131323", 4);
      box(17, -22, 13, 25, "#131323", 4);
      shape("#e7cb37", -33, -23, -28, -54, -20, -66, 20, -66, 28, -54, 33, -23);
      box(-30, -47, 60, 35, paints.auto, 7);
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
      box(-25, -62, 50, 4, "#fff092", 2);
      for (let i = -3; i <= 3; i++) {
        const y = -52 + (9 - i * i) * .55;
        oval(i * 6, y, 2.2, 2.2, i % 2 ? "#ff913c" : "#ffda3b");
      }
      for (const side of [-1, 1]) {
        line("#15152c", 2, side * 28, -42, side * 35, -49);
        box(side * 36 - 3, -55, 6, 9, "#88e6ee", 2);
        oval(side * 22, -20, 10, 7, "#ff566239");
        box(side * 22 - 3, -22, 6, 2, "#fff9cd", 1);
      }
      c.translate(27, -49);
      c.rotate(fx.reduced ? 0 : fx.tassel);
      line("#ffde62", 1, 0, 0, 0, 15);
      oval(0, 10, 2.5, 2.5, "#52ffed");
      shape("#ff398a", 0, 12, -4, 21, 4, 21);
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
        box(-35, -82, 70, 77, paints.bus, 9);
        box(-29, -71, 58, 28, "#151a31", 4);
        shape("#3c3e60", -27, -68, 1, -68, -19, -46, -27, -46);
        box(-35, -38, 70, 4, "#f6d58b");
        box(-28, -25, 11, 6, "#ff587b", 2);
        box(17, -25, 11, 6, "#ff587b", 2);
        box(-12, -14, 24, 4, "#ffeeb0", 1);
        c.font = "bold 8px monospace";
        c.textAlign = "center";
        c.fillStyle = "#fff5ac";
        c.fillText("HORN OK", 0, -26);
        for (let i = -2; i <= 2; i++) box(i * 12 - 2, -79, 4, 3, "#ffeb9d", 1);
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

    function festivalLights(time, boost) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 24; i++) {
          const t = i / 24;
          const x = w * (.5 + side * (.52 - t * .47));
          const y = horizon * (.26 + t * .74 + Math.abs(Math.sin(t * 9.4)) * .15);
          const color = palette[(i + 1) % 3];
          const radius = (.8 + (1 - t) * 2.4) * (1 + .14 * Math.sin(time * 4 + i));
          oval(x, y, radius * 2, radius * 2, color + "32");
          oval(x, y, radius, radius, color);
        }
      }
      if (!boost) return;
      for (let i = 0; i < 18; i++) {
        const z = .35 + ((time * 1.6 + i * .173) % .79);
        const lane = 1 + (i % 2 ? 1 : -1) * (1.16 + (i % 5) * .16);
        stripe(lane, z, z + .066, .004, i % 3 ? "#70ffecbf" : "#ffdb77ba");
      }
    }

    function feedback(fx, player, size) {
      c.save();
      c.translate(player.x, player.y);
      c.scale(size / 72, size / 72);
      for (const p of fx.particles) {
        c.globalAlpha = 1 - p.age / p.life;
        if (p.spark) {
          line(p.color, 2, p.x, p.y, p.x - p.vx * .05, p.y - p.vy * .05);
        } else {
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.spin + p.age * 15);
          shape(p.color, -5, -2, 5, 0, -2, 4);
          c.restore();
        }
      }
      c.restore();
      c.save();
      c.textAlign = "center";
      c.font = "800 13px system-ui";
      fx.popups.forEach((popup, index) => {
        const width = c.measureText(popup.text).width + 20;
        const x = Math.max(width / 2 + 6, Math.min(w - width / 2 - 6, player.x));
        const y = player.y - size - 20 - index * 26 - (fx.reduced ? 0 : popup.age * 26);
        c.globalAlpha = Math.min(1, Math.max(0, (.95 - popup.age) * 5));
        box(x - width / 2, y - 16, width, 23, "#100d25e6", 8);
        c.fillStyle = popup.event === "coin" ? "#ffdd5b" : "#89ffdf";
        c.fillText(popup.text, x, y);
      });
      c.restore();
    }

    function draw(state, time, fx, biome) {
      if (!backdrops || !w || !h) return;
      const still = fx.reduced;
      if (still) time = 0;
      const zoom = still ? 1 : 1 - fx.fov;
      roadWidth = w * .48 * zoom;
      box(0, 0, w, h, "#130d30");
      c.save();
      if (!still) {
        c.translate(w / 2 + fx.dx, h / 2 + fx.dy);
        c.rotate(fx.bank + fx.angle);
        c.translate(-w / 2, -h / 2);
      }
      c.drawImage(backdrops[biome], 0, 0, w, h);
      road(state.distance);
      roadside(state.distance, time);
      festivalLights(time, state.boost && !still);
      const player = project(1, state.position);
      const size = Math.min(w * .157, 110, h * .165) * zoom;
      beam(player.x, player.y - size * .24, size, state.boost);
      const items = [...state.entities].sort((a, b) => a.z - b.z);

      function drawItem(item) {
        const p = project(item.z, item.lane);
        const scale = size / 72 * (.16 + item.z * .84);
        const floats = item.kind === "coin" || item.kind === "chai";
        c.save();
        c.translate(p.x, p.y + (floats && !still ? Math.sin(time * 5 + item.z) * 3 * scale : 0));
        c.scale(scale, scale);
        if (floats) pickup(item.kind);
        else obstacle(item.kind);
        c.restore();
      }

      items.filter(item => item.z <= 1).forEach(drawItem);
      c.save();
      c.translate(player.x, player.y);
      c.scale(size / 72, size / 72);
      rickshaw(state.shield, state.boost, fx);
      c.restore();
      items.filter(item => item.z > 1).forEach(drawItem);
      feedback(fx, player, size);
      c.restore();
      if (fx.flash && !still) box(0, 0, w, h, state.dead ? "#ff947655" : "#9dfff455");
      renderer.present(fx.desaturation);
    }

    return { resize, draw };
  };
})();
