"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { create } = require("./engine");

function setup(items) {
  const game = create();
  game.state.entities = items.map(([kind, lane, z = .937]) => ({ kind, lane, z }));
  game.state.nextRow = Infinity;
  return game;
}

function advance(game, frames) {
  const events = [];
  for (let frame = 0; frame < frames; frame++) events.push(...game.step(1 / 120));
  return events;
}

test("generated rows keep a safe lane and place pickups outside blocked lanes", () => {
  let seed = 123;
  const game = create(() => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  for (let row = 0; row < 4000; row++) {
    game.state.entities = [];
    game.state.seconds = row % 180;
    game.spawnRow();
    const obstacles = game.state.entities.filter(item => ["bus", "pothole", "barricade"].includes(item.kind));
    assert.ok(obstacles.length >= 1 && obstacles.length <= 2);
    assert.equal(new Set(game.state.entities.map(item => item.lane)).size, game.state.entities.length);
    assert.ok(game.state.entities.every(item => item.lane >= 0 && item.lane <= 2));
  }
});

test("lane movement eases and clamps at the road edges", () => {
  const game = setup([]);
  game.move(-1);
  game.move(-1);
  assert.equal(game.state.lane, 0);
  game.step(1 / 120);
  assert.ok(game.state.position > 0 && game.state.position < 1);
  advance(game, 60);
  assert.ok(game.state.position < .01);
  for (let i = 0; i < 4; i++) game.move(1);
  assert.equal(game.state.lane, 2);
});

test("all obstacle types crash in the player's occupied lane", () => {
  for (const kind of ["bus", "barricade", "pothole"]) {
    const game = setup([[kind, 1]]);
    assert.deepEqual(advance(game, 5), ["crash"]);
    assert.equal(game.state.dead, true);
    assert.deepEqual(game.step(.05), []);
    assert.equal(game.reset().dead, false);
  }
});

test("a late lane command does not teleport the player past a bus", () => {
  const game = setup([["bus", 1, .947]]);
  game.move(1);
  assert.deepEqual(game.step(1 / 120), ["crash"]);
});

test("a near miss scores once, while an obstacle two lanes away pays nothing", () => {
  const game = setup([["pothole", 1, .71], ["bus", 2, .71]]);
  game.move(-1);
  assert.deepEqual(advance(game, 190), ["near"]);
  assert.equal(game.state.dead, false);
});

test("coin rewards, chai boost and single-hit shielding work through collision", () => {
  const game = setup([["coin", 1], ["chai", 1, .92], ["bus", 1, .78], ["pothole", 1, .63]]);
  assert.deepEqual(advance(game, 150), ["coin", "chai", "shield", "crash"]);
  assert.ok(game.state.fare > 25);
  assert.ok(game.state.boost > 0);
  assert.equal(game.state.shield, 0);
});

test("speed ramps, boost expires and a neighboring lane stays reachable at top speed", () => {
  const game = setup([]);
  const originalSpeed = game.state.speed;
  game.state.boost = 5;
  advance(game, 601);
  assert.equal(game.state.boost, 0);
  assert.ok(game.state.speed > originalSpeed);
  game.state.seconds = 180;
  game.move(1);
  advance(game, 51);
  assert.ok(game.state.position > 1.98);
  assert.equal(game.state.speed, .64);
});
