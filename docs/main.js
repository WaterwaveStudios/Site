import { STEP, createBoat, createWater, heightAt, sendSwell, slopeAt, splash, stepBoat, stepWater } from "./water.js";

const hero = document.querySelector("#sea");
const shore = document.querySelector(".shore");
const layers = [...hero.querySelectorAll("canvas")].map((canvas) => ({ canvas, pen: canvas.getContext("2d") }));
const [farLayer, nearLayer] = layers;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const colours = getComputedStyle(document.documentElement);
const paint = Object.fromEntries(["far", "near", "deep", "hull", "sail"].map((name) => [name, colours.getPropertyValue(`--${name}`)]));

let size, water, boat;
let running = false;
let before = 0;
let owed = 0;
let still = 0;

function measure() {
  const box = hero.getBoundingClientRect();
  if (size && size.width === box.width && size.height === box.height) return;
  const kept = boat ? boat.x / size.width : 0.72;
  const scale = Math.max(0.5, Math.min(1.15, box.width / 1280));
  size = { width: box.width, height: box.height, scale, line: shore.offsetTop };
  const dots = Math.min(2, devicePixelRatio);
  for (const { canvas, pen } of layers) {
    canvas.width = Math.round(box.width * dots);
    canvas.height = Math.round(box.height * dots);
    pen.setTransform(dots, 0, 0, dots, 0, 0);
  }
  water = createWater(box.width, 110 * scale);
  boat = createBoat(kept * box.width);
  draw();
}

// At rest the surface is a row of round troughs and sharp crests, like the w's in the name.
function surface(x, { arch, tall, shift, follow }) {
  const rest = tall * (1 - Math.abs(Math.sin((Math.PI * (x + shift)) / arch)));
  return rest + heightAt(water, x) * follow;
}

function drawSea(pen, line, shape, colour) {
  pen.beginPath();
  pen.moveTo(0, size.height);
  for (let x = 0; x <= size.width + 4; x += 4) pen.lineTo(x, line - surface(x, shape));
  pen.lineTo(size.width + 4, size.height);
  pen.fillStyle = colour;
  pen.fill();
}

function drawBoat(pen, line) {
  pen.save();
  pen.translate(boat.x, line - heightAt(water, boat.x));
  pen.rotate(-Math.atan(slopeAt(water, boat.x) * 0.7));
  pen.scale(size.scale * 1.3, size.scale * 1.3);
  pen.fillStyle = paint.sail;
  pen.beginPath(); pen.moveTo(4, -30); pen.lineTo(4, -112); pen.quadraticCurveTo(54, -78, 52, -30); pen.fill();
  pen.beginPath(); pen.moveTo(-4, -30); pen.lineTo(-4, -92); pen.quadraticCurveTo(-34, -64, -36, -30); pen.fill();
  pen.fillStyle = paint.hull;
  pen.beginPath(); pen.moveTo(-52, -22); pen.lineTo(60, -22); pen.arc(26, -22, 34, 0, Math.PI / 2); pen.lineTo(-18, 12); pen.arc(-18, -22, 34, Math.PI / 2, Math.PI); pen.fill();
  pen.restore();
}

function draw() {
  const { scale, line } = size;
  for (const { pen } of layers) pen.clearRect(0, 0, size.width, size.height);
  drawSea(farLayer.pen, line - 74 * scale, { arch: 150 * scale, tall: 16 * scale, shift: 40, follow: 0.45 }, paint.far);
  drawSea(nearLayer.pen, line - 30 * scale, { arch: 190 * scale, tall: 20 * scale, shift: 110, follow: 0.75 }, paint.near);
  drawBoat(nearLayer.pen, line - 4 * scale);
  drawSea(nearLayer.pen, line - 2, { arch: 240 * scale, tall: 24 * scale, shift: 0, follow: 1 }, paint.deep);
}

function frame(now) {
  const passed = Math.min(0.05, (now - before) / 1000);
  before = now;
  owed += passed;
  while (owed >= STEP) {
    owed -= STEP;
    stepWater(water);
    stepBoat(boat, water);
  }
  draw();
  const moving = Math.abs(boat.speed) > 1 || water.height.some((h) => Math.abs(h) > 0.2);
  still = moving ? 0 : still + 1;
  running = still < 30;
  if (running) requestAnimationFrame(frame);
}

function wake() {
  still = 0;
  if (running) return;
  running = true;
  before = performance.now();
  requestAnimationFrame(frame);
}

hero.classList.add("live");

hero.addEventListener("pointerdown", (event) => {
  if (event.target.closest("a")) return;
  splash(water, event.clientX, 80 * size.scale);
  wake();
});

let lastX = null;
hero.addEventListener("pointermove", (event) => {
  const moved = lastX === null ? 0 : event.clientX - lastX;
  lastX = event.clientX;
  if (calm.matches || Math.abs(moved) < 2) return;
  const depth = event.clientY - hero.getBoundingClientRect().top;
  if (depth < size.line - 260 * size.scale) return;
  sendSwell(water, event.clientX, Math.min(9, Math.abs(moved) * 0.4) * size.scale, Math.sign(moved), 60);
  wake();
});
hero.addEventListener("pointerleave", () => { lastX = null; });

new ResizeObserver(measure).observe(hero);
measure();
if (!calm.matches) {
  sendSwell(water, -200, 70 * size.scale, 1, 120);
  wake();
}
