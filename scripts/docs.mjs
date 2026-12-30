#!/usr/bin/env node
// Regenerates the demo pictures in docs/ from the demo.
//
// Needs Playwright (not a package dependency) and its Chromium:
//   npm install --no-save playwright
//   npx playwright install chromium
//   node scripts/docs.mjs
//
// Builds the demo, opens it at 1024 x 720 with a device scale factor of
// 2 in Chromium, sets the states the pictures show, and writes
// docs/demo@2x.png plus the window crops with 16px of desktop around
// each window.
import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const dist = join(root, "demo/dist");
const docs = join(root, "docs");
const MARGIN = 16;
const VIEW = { width: 1024, height: 720 };

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright is needed to make the docs pictures:\n" +
    "  npm install --no-save playwright\n" +
    "  npx playwright install chromium");
  process.exit(1);
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = normalize(join(dist, decodeURIComponent(path)));
    if (file !== dist && !file.startsWith(dist + sep))
      throw new Error("outside dist");
    const body = await readFile(file);
    res.writeHead(200, {
      "content-type": types[extname(file)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});

const built = spawnSync(process.execPath, [join(root, "demo/build.mjs")], {
  cwd: root, stdio: "inherit",
});
if (built.status !== 0) process.exit(built.status ?? 1);

await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    timezoneId: "UTC",
  });
  const page = await context.newPage();
  // The menu bar clock is part of the demo: fix it at 9:41 AM UTC so the
  // picture can be made again, while timers keep running normally.
  await page.clock.setFixedTime(new Date("2026-01-01T09:41:00Z"));
  const fonts = async () => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
  };
  const icon = async (label) => {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const found = page.locator(".dsk-icon")
      .filter({ hasText: new RegExp(`^${escaped}$`) }).first();
    await found.dblclick();
    await page.waitForTimeout(250);
  };
  const closeAll = async () => {
    for (let i = 0; i < 12; i++) {
      const boxes = page.locator(".osm-window:not([hidden]) .osm-close");
      if (await boxes.count() === 0) break;
      await boxes.first().click({ force: true });
      await page.waitForTimeout(80);
    }
  };
  const onlyWindow = () => page.locator(".osm-window:not([hidden])").last();
  const crop = async (name) => {
    await fonts();
    const b = await onlyWindow().boundingBox();
    if (!b) throw new Error(`no visible window for ${name}`);
    const clip = {
      x: Math.round(b.x) - MARGIN,
      y: Math.round(b.y) - MARGIN,
      width: Math.round(b.width) + 2 * MARGIN,
      height: Math.round(b.height) + 2 * MARGIN,
    };
    // The isolated window crops show plain desktop around each window;
    // hide the icon column so a crop reaching its edge stays clean.
    await page.evaluate(() => {
      const icons = document.getElementById("icons");
      if (icons) icons.style.visibility = "hidden";
    });
    try {
      await page.screenshot({ path: join(docs, name), clip });
    } finally {
      await page.evaluate(() => {
        const icons = document.getElementById("icons");
        if (icons) icons.style.visibility = "";
      });
    }
    console.log(`wrote docs/${name}`);
  };
  const open = async (label, name, after) => {
    await closeAll();
    await icon(label);
    if (after) await after();
    await crop(name);
  };

  await page.goto(base + "/");
  await fonts();
  await page.waitForTimeout(2300); // the Finder's read-disk arrows finish
  await page.screenshot({ path: join(docs, "demo@2x.png") });
  console.log("wrote docs/demo@2x.png");

  await open("Controls", "controls.png");

  await closeAll();
  await icon("Osmium HD");
  await page.waitForTimeout(2300);
  await page.locator(".osm-lv-row", { hasText: "Control Panel" }).first()
    .click();
  await crop("finder.png");

  await open("Control Panel", "panel.png", async () => {
    await page.locator(".pnl-row", { hasText: /^Diamonds$/ }).click();
    await page.waitForTimeout(80);
  });

  await open("Appearance", "appearance.png");

  await closeAll();
  await icon("Read Me");
  await page.waitForTimeout(250);
  await onlyWindow().locator("textarea").evaluate((view, phrase) => {
    const at = view.value.indexOf(phrase);
    if (at < 0) throw new Error("phrase not found");
    view.focus();
    view.setSelectionRange(at, at + phrase.length);
  }, "read-only documents");
  await crop("foolscap.png");
} finally {
  await browser.close();
  server.close();
}
