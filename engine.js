(function (root) {
  "use strict";

  const KINDS = ["bus", "barricade", "pothole"];
  const HIT_START = 0.94;
  const HIT_END = 1.045;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function create(random = Math.random) {
    let state;
    const laneAtRandom = () => Math.floor(random() * 3);
    const entity = (kind, lane, z = 0) => ({ kind, lane, z, adjacent: false });

    function reset() {
      state = {
        lane: 1, position: 1, seconds: 0, distance: 0, nextRow: 1.1,
        fare: 0, speed: 0.29, shield: 0, boost: 0, dead: false,
        coins: 0, nearMisses: 0, streak: 0, maxStreak: 0, coinStreak: 0,
        entities: [entity("coin", 1, 0.16), entity("bus", 0, 0.02)],
      };
      return state;
    }

    function move(direction) {
      if (!state.dead) state.lane = clamp(state.lane + Math.sign(direction), 0, 2);
    }

    function spawnRow() {
      const safe = laneAtRandom();
      const blocked = [0, 1, 2].filter(lane => lane !== safe);
      if (random() < 0.5) blocked.reverse();
      const count = random() < Math.min(0.76, 0.19 + state.seconds / 95) ? 2 : 1;
      for (const lane of blocked.slice(0, count)) {
        state.entities.push(entity(KINDS[Math.floor(random() * KINDS.length)], lane));
      }
      const pickup = random();
      if (pickup < 0.82) {
        state.entities.push(entity(pickup < 0.16 ? "chai" : "coin", safe));
      }
    }

    function step(dt, onEvent) {
      if (state.dead || dt <= 0) return [];
      dt = Math.min(dt, 0.05);
      const events = [];
      function emit(name, item) {
        events.push(name);
        onEvent?.(name, Math.sign(item.lane - state.position));
      }
      state.seconds += dt;
      state.boost = Math.max(0, state.boost - dt);
      state.speed = Math.min(0.64, 0.29 + state.seconds * 0.0036) + (state.boost ? 0.105 : 0);
      const travel = state.speed * dt;
      state.distance += travel;
      state.fare += travel * (state.boost ? 94 : 47);
      const oldPosition = state.position;
      state.position += (state.lane - state.position) * (1 - Math.exp(-13 * dt));
      if (state.distance >= state.nextRow) {
        spawnRow();
        state.nextRow += Math.max(0.32, 0.52 - state.seconds * 0.0024);
      }

      let passedObstacle = false;
      for (const item of state.entities) {
        const oldZ = item.z;
        item.z += travel;
        if (item.done || item.z < HIT_START || oldZ >= HIT_END) continue;
        const first = clamp((HIT_START - oldZ) / travel, 0, 1);
        const last = clamp((HIT_END - oldZ) / travel, 0, 1);
        const from = oldPosition + (state.position - oldPosition) * first - item.lane;
        const to = oldPosition + (state.position - oldPosition) * last - item.lane;
        const separation = from * to <= 0 ? 0 : Math.min(Math.abs(from), Math.abs(to));
        const pickup = item.kind === "coin" || item.kind === "chai";
        const hitWidth = item.kind === "bus" ? 0.52 : item.kind === "barricade" ? 0.46 : 0.42;
        if (separation <= hitWidth) {
          item.done = true;
          if (item.kind === "coin") {
            state.fare += 25;
            state.coins++;
            state.coinStreak++;
            emit("coin", item);
          } else if (item.kind === "chai") {
            state.shield = 1;
            state.boost = 5;
            emit("chai", item);
          } else if (state.shield) {
            state.shield = 0;
            state.streak = state.coinStreak = 0;
            emit("shield", item);
          } else {
            state.dead = true;
            emit("crash", item);
            break;
          }
        } else if (!pickup && separation <= 1.12) {
          item.adjacent = true;
        }
        if (item.done || item.z < HIT_END) continue;
        if (item.kind === "coin") state.coinStreak = 0;
        if (!pickup) passedObstacle = true;
        if (!pickup && item.adjacent) {
          state.fare += 15;
          state.nearMisses++;
          state.maxStreak = Math.max(state.maxStreak, ++state.streak);
          emit("near", item);
        }
      }
      if (passedObstacle && !events.includes("near")) state.streak = 0;
      state.entities = state.entities.filter(item => !item.done && item.z < 1.19);
      return events;
    }

    reset();
    return { get state() { return state; }, reset, move, step, spawnRow };
  }

  if (typeof module === "object") module.exports = { create };
  else root.RickshawGame = { create };
})(globalThis);
