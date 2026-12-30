// A strip of water: one height and one speed for every few pixels of its width.
// Heights are in pixels above the resting line. Time moves in fixed steps.

export const STEP = 1 / 120;

const SPACING = 8;
const OFFSCREEN = 480; // water past each edge, so a wave can arrive from out of sight
const WAVE_SPEED = 300;
const DAMPING = 1.5;
const PULL_TO_REST = 1.2;

const SLOPE_PUSH = 260;
const CARRY = 45;
const DRAG = 0.9;
const BOAT_MARGIN = 80;

const within = (value, limit) => Math.max(-limit, Math.min(limit, value));

export function createWater(width, limit = 110) {
  const columns = Math.ceil((width + 2 * OFFSCREEN) / SPACING) + 1;
  return { width, limit, height: new Float32Array(columns), speed: new Float32Array(columns) };
}

export function stepWater({ height, speed, limit }) {
  const last = height.length - 1;
  const spread = (WAVE_SPEED / SPACING) ** 2;
  for (let i = 1; i < last; i++) {
    const bend = height[i - 1] + height[i + 1] - 2 * height[i];
    speed[i] += (spread * bend - PULL_TO_REST * height[i] - DAMPING * speed[i]) * STEP;
  }
  for (let i = 1; i < last; i++) {
    height[i] = within(height[i] + speed[i] * STEP, limit);
  }
  // The ends copy their neighbour a moment later, so waves leave instead of bouncing back.
  const leave = (WAVE_SPEED / SPACING) * STEP;
  height[0] += (height[1] - height[0]) * leave;
  height[last] += (height[last - 1] - height[last]) * leave;
}

function addBump(water, at, size, spread, direction) {
  for (let i = 0; i < water.height.length; i++) {
    const away = i * SPACING - OFFSCREEN - at;
    const bump = size * Math.exp(-((away / spread) ** 2));
    water.height[i] = within(water.height[i] + bump, water.limit);
    water.speed[i] += direction * WAVE_SPEED * bump * ((2 * away) / spread ** 2);
  }
}

/** Lifts the water at one spot, which sends a wave both ways. */
export function splash(water, at, size, spread = 70) {
  addBump(water, at, size, spread, 0);
}

/** Sends one wave right (1) or left (-1). */
export function sendSwell(water, at, size, direction, spread = 90) {
  addBump(water, at, size, spread, direction);
}

export function heightAt({ height }, x) {
  const place = Math.max(0, Math.min(height.length - 1.001, (x + OFFSCREEN) / SPACING));
  const i = Math.floor(place);
  return height[i] + (height[i + 1] - height[i]) * (place - i);
}

export function slopeAt(water, x, reach = 32) {
  return (heightAt(water, x + reach) - heightAt(water, x - reach)) / (2 * reach);
}

export function createBoat(x) {
  return { x, speed: 0 };
}

/** Moves the boat. Returns 1 when it left on the right, -1 on the left, otherwise 0. */
export function stepBoat(boat, water) {
  const slope = slopeAt(water, boat.x);
  const column = Math.max(0, Math.min(water.speed.length - 1, Math.round((boat.x + OFFSCREEN) / SPACING)));
  // Water rising ahead of the boat and falling behind it is a wave going past, and it carries the boat.
  const carry = -water.speed[column] * slope;
  boat.speed += (-slope * SLOPE_PUSH + carry * CARRY - boat.speed * DRAG) * STEP;
  boat.x += boat.speed * STEP;
  if (boat.x > water.width + BOAT_MARGIN) { boat.x = -BOAT_MARGIN + 1; }
  else if (boat.x < -BOAT_MARGIN) { boat.x = water.width + BOAT_MARGIN - 1; }
}
