import { test } from "node:test";
import assert from "node:assert/strict";
import { createWater, stepWater, splash, sendSwell, createBoat, stepBoat, STEP } from "../docs/water.js";

const WIDTH = 1440;
const run = (water, seconds, each = () => {}) => {
  for (let t = 0; t < seconds; t += STEP) { stepWater(water); each(); }
};
const highest = (water) => Math.max(...water.height.map(Math.abs));
const crest = (water) => water.height.indexOf(Math.max(...water.height));

test("still water stays still", () => {
  const water = createWater(WIDTH);
  run(water, 1);
  assert.equal(highest(water), 0);
});

test("a swell travels the way it was sent", () => {
  const right = createWater(WIDTH), left = createWater(WIDTH);
  sendSwell(right, 700, 50, 1);
  sendSwell(left, 700, 50, -1);
  const start = crest(right);
  run(right, 0.8); run(left, 0.8);
  assert.ok(crest(right) > start + 10);
  assert.ok(crest(left) < start - 10);
});

test("the water is calm again within five seconds", () => {
  const water = createWater(WIDTH);
  sendSwell(water, 0, 70, 1);
  splash(water, 700, 60);
  run(water, 5);
  assert.ok(highest(water) < 1.5, `still ${highest(water)}px high`);
});

test("a storm of input stays inside the limit", () => {
  const water = createWater(WIDTH);
  run(water, 3, () => splash(water, 700, 500));
  assert.ok(water.height.every((h) => Number.isFinite(h) && Math.abs(h) <= water.limit));
});

test("a swell carries the boat along with it, both ways", () => {
  for (const way of [1, -1]) {
    const water = createWater(WIDTH), boat = createBoat(720);
    sendSwell(water, 720 - way * 400, 60, way);
    run(water, 5, () => stepBoat(boat, water));
    const moved = (boat.x - 720) * way;
    assert.ok(moved > 80 && moved < 600, `moved ${moved}px`);
  }
});

test("leaving one side brings the boat back on the other", () => {
  const water = createWater(WIDTH), boat = createBoat(WIDTH + 200);
  stepBoat(boat, water);
  assert.ok(boat.x < 0);
  boat.x = -200;
  stepBoat(boat, water);
  assert.ok(boat.x > WIDTH);
});

test("a swell still reaches a boat that has just come in from either edge", () => {
  for (const [x, way] of [[-79, 1], [WIDTH + 79, -1]]) {
    const water = createWater(WIDTH), boat = createBoat(x);
    sendSwell(water, x - way * 300, 60, way);
    run(water, 3, () => stepBoat(boat, water));
    assert.ok((boat.x - x) * way > 80, `moved ${(boat.x - x) * way}px`);
  }
});
