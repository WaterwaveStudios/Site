import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const root = new URL("../docs/", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
const text = readdirSync(root).filter((n) => /\.(html|css|js|svg|txt)$/.test(n));

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("the text is readable, on the one dark blue colour set", () => {
  const c = Object.fromEntries([...read("style.css").matchAll(/--(\w+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  assert.equal(c.sky, "#10233f");
  assert.ok(contrast(c.ink, c.sky) >= 4.5, "ink on sky");
  assert.ok(contrast(c.ink, c.moon) >= 3, "lettering on the moon");
  assert.ok(contrast(c.ink, c.sail) >= 1.5, "the sail in front of the lettering");
  assert.ok(contrast(c.paper, c.deep) >= 7, "text on the sea");
  assert.match(read("index.html"), new RegExp(`theme-color" content="${c.sky}"`));
});

test("every local file the page asks for exists", () => {
  const refs = [...read("index.html").matchAll(/(?:href|src)="(?!https?:|mailto:|#)([^"]+)"/g)].map((m) => m[1]);
  refs.push(...[...read("style.css").matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]));
  assert.ok(refs.length >= 4);
  for (const ref of refs) assert.ok(existsSync(new URL(ref.replace(/^\//, ""), root)), ref);
});

test("the studio address is the only email address", () => {
  const found = text.filter((name) => name.endsWith(".html")).flatMap((name) => read(name).replaceAll("<wbr>", "").match(/[\w.+-]+@[\w-]+\.\w+/g));
  assert.deepEqual([...new Set(found)], ["hello@waterwavestudios.com"]);
});

test("the custom domain is the one the page names", () => {
  assert.match(read("index.html"), new RegExp(`rel="canonical" href="https://${read("CNAME").trim()}/"`));
});

test("the picture shown with a shared link exists at the size sites expect", () => {
  const [, file] = read("index.html").match(/og:image" content="https:\/\/waterwavestudios\.com\/([^"]+)"/);
  const png = readFileSync(new URL(file, root));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test("everything but the footer is inside main", () => {
  assert.match(read("index.html"), /<body>\s*<main>[\s\S]*<\/main>\s*<footer>/);
});
