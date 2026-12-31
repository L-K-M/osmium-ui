// @vitest-environment happy-dom
// Two copies of the library (two module instances, as two bundles in
// one page) share installOsmium, setAppearance and the follow-sprite
// registry.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as AppearanceModule from "./appearance.js";
import type * as InstallModule from "./install.js";

const prop = (name: string) =>
  document.documentElement.style.getPropertyValue(name);

let fonts: Set<unknown>;
let added: number;
let deleted: number;
let fontsDescriptor: PropertyDescriptor | undefined;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetModules();
  // Each test installs a new mock FontFaceSet. Keep sharing between
  // copies within the test, but never reuse the previous page's state.
  Reflect.deleteProperty(globalThis, Symbol.for("osmium-ui.runtime.v1"));
  document.documentElement.removeAttribute("style");
  document.head.innerHTML = "";
  fonts = new Set();
  added = 0;
  deleted = 0;
  fontsDescriptor = Object.getOwnPropertyDescriptor(document, "fonts");
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      add(f: unknown) { added++; fonts.add(f); },
      delete(f: unknown) { deleted++; return fonts.delete(f); },
      get size() { return fonts.size; },
    },
  });
  vi.stubGlobal("FontFace", class {
    load() { return Promise.resolve(this); }
  });
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (fontsDescriptor) Object.defineProperty(document, "fonts", fontsDescriptor);
  else delete (document as { fonts?: unknown }).fonts;
  error.mockRestore();
});

async function copies(): Promise<{
  A: typeof AppearanceModule; B: typeof AppearanceModule;
  I1: typeof InstallModule; I2: typeof InstallModule;
}> {
  vi.resetModules();
  const A = await import("./appearance.js");
  const I1 = await import("./install.js");
  vi.resetModules();
  const B = await import("./appearance.js");
  const I2 = await import("./install.js");
  return { A, B, I1, I2 };
}

describe("two copies of the library in one page", () => {
  it("keep the styles and active row IDs of their lists separate", async () => {
    const first = await import("./listview.js");
    vi.resetModules();
    const second = await import("./listview.js");
    function mount(module: typeof first, label: string, rowHeight: number) {
      const host = document.body.appendChild(document.createElement("div"));
      const list = module.mountListView<string>(host, {
        label, rowHeight, key: row => row, cell: row => row,
        columns: [{ id: "name", title: "Name", width: 140 }],
      });
      list.setRows([label]);
      list.select(label);
      return { host, list };
    }
    const a = mount(first, "Archive", 23);
    const b = mount(second, "Inbox", 29);
    try {
      for (const { host } of [a, b]) {
        const grid = host.querySelector('[role="grid"]')!;
        const active = grid.getAttribute("aria-activedescendant")!;
        const row = host.querySelector(".osm-lv-row");
        expect(row).not.toBeNull();
        expect(document.getElementById(active)).toBe(row);
      }
      expect(a.host.dataset["osmLv"]).not.toBe(b.host.dataset["osmLv"]);
    } finally {
      for (const { list, host } of [a, b]) {
        list.destroy();
        host.remove();
      }
    }
  });

  it("share one appearance instead of resetting each other's changes", async () => {
    const { A, B } = await copies();
    A.setAppearance({ accent: { release: "8.5", name: "Sunny" } });
    expect(B.getAppearance().accent)
      .toEqual({ release: "8.5", name: "Sunny" });
    expect(prop("--osm-accent-4")).toBe("#ccab3b");

    // A partial change from the other copy keeps the accent.
    B.setAppearance({ highlight: { release: "8.0", name: "Red" } });
    expect(prop("--osm-accent-4")).toBe("#ccab3b");
    expect(A.getAppearance().highlight)
      .toEqual({ release: "8.0", name: "Red" });
    expect(A.getAppearance().accent)
      .toEqual({ release: "8.5", name: "Sunny" });
  });

  it("redraw one copy's following sprites when the other changes the accent", async () => {
    const { A, B, I1 } = await copies();
    // Register through the appearance module's install copy.
    A.setAppearance({ accent: { release: "8.5", name: "Sunny" } });
    const I = I1;
    I.registerSprites({ "two-follow": ["p"] }, {}, { accent: "follow" });
    expect(decodeURIComponent(prop("--osm-sprite-two-follow")))
      .toContain('fill="#f5db61"'); // Sunny A2
    // The other copy's install module shares the following registry.
    B.setAppearance({ accent: { release: "8.0", name: "Gold" } });
    expect(decodeURIComponent(prop("--osm-sprite-two-follow")))
      .toContain('fill="#cccc00"'); // Gold A2
    expect(prop("--osm-accent-4")).toBe("#666600");
  });

  it("install the sprites and fonts once between them", async () => {
    const { I1, I2 } = await copies();
    const p1 = I1.installOsmium();
    const p2 = I2.installOsmium();
    expect(p2).toBe(p1);
    await p1;
    expect(document.head.querySelectorAll("style")).toHaveLength(1);
    expect(fonts.size).toBe(8);
    expect(added).toBe(8);
    expect(document.head.textContent).toContain("--osm-sprite-close:");
    // A later call from either copy is still the same settle.
    expect(I1.installOsmium()).toBe(p1);
    expect(I2.installOsmium()).toBe(p1);
    expect(added).toBe(8);
  });

  it("reinstalls after the page drops the sprite style", async () => {
    const { I1 } = await copies();
    await I1.installOsmium();
    document.head.innerHTML = "";
    const addedBefore = added, deletedBefore = deleted;
    vi.resetModules();
    const I3 = await import("./install.js");
    const p = I3.installOsmium();
    expect(p).not.toBe(undefined);
    await p;
    expect(document.head.querySelectorAll("style")).toHaveLength(1);
    expect(fonts.size).toBe(8);
    expect(added - addedBefore).toBe(8);
    expect(deleted - deletedBefore).toBe(8);
  });
});
