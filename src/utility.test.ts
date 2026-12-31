// @vitest-environment happy-dom
// Utility windows: the kind option and the crosshatched drag region
// drawn from the Mac OS 8 HIG.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hostWindow } from "./host.js";
import type { HostedWindow } from "./host.js";
import { mountWindow } from "./window.js";
import type { OsmiumWindow } from "./window.js";

const windows: OsmiumWindow[] = [];
const hosted: HostedWindow[] = [];
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  document.body.textContent = "";
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  for (const h of hosted) h.destroy();
  hosted.length = 0;
  for (const w of windows) w.destroy();
  windows.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  error.mockRestore();
});

function mount(kind?: "document" | "utility"): HTMLElement {
  const el = document.createElement("div");
  document.body.append(el);
  const win = mountWindow(el, {
    title: "Palette",
    ...(kind ? { kind } : {}),
    onClose: () => {}, onCollapse: () => {},
  });
  windows.push(win);
  return el;
}

describe("utility windows", () => {
  it("have the osm-utility class only when kind is utility", () => {
    expect(mount().classList.contains("osm-utility")).toBe(false);
    expect(mount("document").classList.contains("osm-utility")).toBe(false);
    const util = mount("utility");
    expect(util.classList.contains("osm-window")).toBe(true);
    expect(util.classList.contains("osm-utility")).toBe(true);
    // The measured chrome still builds: boxes, title and content.
    expect(util.querySelectorAll(".osm-box")).toHaveLength(2);
    expect(util.querySelector(".osm-title")?.textContent).toBe("Palette");
    expect(util.querySelector(".osm-content")).not.toBeNull();
  });

  it("hostWindow passes kind through", () => {
    const el = document.createElement("div");
    document.body.append(el);
    const h = hostWindow(el, { title: "Palette", kind: "utility" });
    hosted.push(h);
    expect(el.classList.contains("osm-utility")).toBe(true);
  });

  it("draw the crosshatch across the top drag region, not pinstripes", () => {
    const css = readFileSync(join(process.cwd(), "osmium.css"), "utf8");
    const root = css.slice(css.indexOf(":root {"), css.indexOf("\n}\n"));
    expect(root).toMatch(/--osm-utility-hatch: url\("data:image\/svg\+xml,/);
    const titlebar = css.match(
      /^\.osm-window\.osm-utility \.osm-titlebar \{([^}]*)\}/m)?.[1] ?? "";
    expect(titlebar).toContain("left: 1px; right: 1px; top: 1px;");
    expect(titlebar).toContain("height: 19px;");
    expect(titlebar).toMatch(/var\(--osm-utility-hatch\).*4px 4px repeat/);
    expect(css).toMatch(/^\.osm-utility \.osm-stripes \{ display: none; \}/m);
    expect(css).toMatch(/^\.osm-window\.osm-utility \{ z-index: 20; \}/m);
  });
});
