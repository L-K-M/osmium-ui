// @vitest-environment happy-dom
// The start: a refused inline style sheet (strict CSP) falls back to
// inline custom properties on the root, and a failed font install can be
// tried again.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as InstallModule from "./install.js";
import type * as AppearanceModule from "./appearance.js";


let I: typeof InstallModule;
let A: typeof AppearanceModule;
let fonts: Set<{ family?: string; weight?: string }>;
let added: number;
let deleted: number;
let fontsDescriptor: PropertyDescriptor | undefined;
let sheetDescriptor: PropertyDescriptor | undefined;

function defineFonts(): void {
  fonts = new Set();
  added = 0;
  deleted = 0;
  fontsDescriptor = Object.getOwnPropertyDescriptor(document, "fonts");
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      add(f: { family?: string; weight?: string }) {
        added++;
        fonts.add(f);
      },
      delete(f: { family?: string; weight?: string }) {
        deleted++;
        return fonts.delete(f);
      },
      get size() { return fonts.size; },
    },
  });
}

/** A FontFace whose first load() rejects, then works. */
function defineFontFace(refuseOnce: boolean): void {
  let refuse = refuseOnce;
  vi.stubGlobal("FontFace", class {
    readonly family: string;
    readonly weight: string;
    constructor(family: string, _bytes: ArrayBuffer,
                d: { weight: string }) {
      this.family = family;
      this.weight = d.weight;
    }
    load(): Promise<this> {
      if (refuse) {
        refuse = false;
        return Promise.reject(new TypeError("simulated font refusal"));
      }
      return Promise.resolve(this);
    }
  });
}

beforeEach(async () => {
  vi.resetModules();
  // Each test installs a new mock FontFaceSet. Keep sharing between
  // copies within the test, but never reuse the previous page's state.
  Reflect.deleteProperty(globalThis, Symbol.for("osmium-ui.runtime.v1"));
  document.documentElement.removeAttribute("style");
  document.head.innerHTML = "";
  defineFonts();
  sheetDescriptor = Object.getOwnPropertyDescriptor(
    HTMLStyleElement.prototype, "sheet");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  if (fontsDescriptor) Object.defineProperty(document, "fonts", fontsDescriptor);
  else delete (document as { fonts?: unknown }).fonts;
  if (sheetDescriptor) {
    Object.defineProperty(HTMLStyleElement.prototype, "sheet", sheetDescriptor);
  } else {
    delete (HTMLStyleElement.prototype as { sheet?: unknown }).sheet;
  }
});

const prop = (name: string) =>
  document.documentElement.style.getPropertyValue(name);

describe("installOsmium under a strict Content-Security-Policy", () => {
  beforeEach(() => {
    // A style sheet the browser refused: its .sheet is null.
    Object.defineProperty(HTMLStyleElement.prototype, "sheet", {
      configurable: true, get: () => null,
    });
    defineFontFace(false);
  });

  it("writes the sprites as inline root properties instead", async () => {
    I = await import("./install.js");
    await I.installOsmium();
    expect(document.head.querySelectorAll("style")).toHaveLength(0);
    expect(prop("--osm-sprite-close")).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(prop("--osm-sprite-grow")).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(fonts.size).toBe(8);
  });

  it("draws fixed and following app sprites too", async () => {
    I = await import("./install.js");
    A = await import("./appearance.js");
    await I.installOsmium();
    I.registerSprites({ "t-fixed": ["q"] });
    I.registerSprites({ "t-follow": ["p"] }, {}, { accent: "follow" });
    expect(decodeURIComponent(prop("--osm-sprite-t-fixed")))
      .toContain('fill="#ccccff"');
    expect(decodeURIComponent(prop("--osm-sprite-t-follow")))
      .toContain('fill="#9999ff"');
    A.setAppearance({ accent: { release: "8.5", name: "Sunny" } });
    expect(decodeURIComponent(prop("--osm-sprite-t-follow")))
      .toContain('fill="#f5db61"');
    expect(decodeURIComponent(prop("--osm-sprite-t-fixed")))
      .toContain('fill="#ccccff"');
  });

  it("keeps a pre-install accent and inline overrides", async () => {
    A = await import("./appearance.js");
    I = await import("./install.js");
    A.setAppearance({ accent: { release: "8.0", name: "Gold" } });
    const fill = prop("--osm-sprite-fill");
    const slider = prop("--osm-sprite-slider-thumb");
    const scroll = prop("--osm-sprite-scroll-thumb");
    expect(decodeURIComponent(fill)).toContain('fill="#999900"');
    // An app's own inline sprite override on the root, too.
    document.documentElement.style.setProperty("--osm-sprite-close",
                                               "url(custom.svg)");
    await I.installOsmium();
    expect(prop("--osm-sprite-fill")).toBe(fill);
    expect(prop("--osm-sprite-slider-thumb")).toBe(slider);
    expect(prop("--osm-sprite-scroll-thumb")).toBe(scroll);
    expect(prop("--osm-sprite-close")).toBe("url(custom.svg)");
    expect(prop("--osm-sprite-grow"))
      .toMatch(/^url\("data:image\/svg\+xml,/);
    expect(A.getAppearance().accent)
      .toEqual({ release: "8.0", name: "Gold" });
  });

  it("still replaces a fixed sprite registered again", async () => {
    I = await import("./install.js");
    await I.installOsmium();
    I.registerSprites({ "t-fixed": ["q"] });
    expect(decodeURIComponent(prop("--osm-sprite-t-fixed")))
      .toContain('fill="#ccccff"');
    I.registerSprites({ "t-fixed": ["p"] });
    expect(decodeURIComponent(prop("--osm-sprite-t-fixed")))
      .toContain('fill="#9999ff"');
  });
});

describe("a failed install can be tried again", () => {
  beforeEach(() => defineFontFace(true));

  it("forgets the rejected attempt and removes its faces", async () => {
    I = await import("./install.js");
    const p1 = I.installOsmium();
    expect(I.installOsmium()).toBe(p1);
    await expect(p1).rejects.toThrow("simulated font refusal");
    expect(fonts.size).toBe(0);
    expect(deleted).toBe(8);
    expect(document.head.querySelectorAll("style")).toHaveLength(1);

    const p3 = I.installOsmium();
    expect(p3).not.toBe(p1);
    await p3;
    expect(fonts.size).toBe(8);
    expect(added).toBe(16);
    expect(deleted).toBe(8);
    // The sprites were installed once, not again on the retry.
    expect(document.head.querySelectorAll("style")).toHaveLength(1);
    expect(prop("--osm-sprite-close")).toBe("");
    expect(document.head.textContent).toContain("--osm-sprite-close:");
  });
});
