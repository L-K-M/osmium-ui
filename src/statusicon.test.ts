// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { STATUS_ICON_SPRITES } from "./statusiconsprites.js";
import { mountStatusIcon } from "./statusicons.js";
import { allSprites } from "./sprites.js";

beforeEach(() => { document.body.textContent = ""; });

describe("status icon sprites", () => {
  it("are 16 x 16 grids published with the built-in sprites", () => {
    expect(Object.keys(STATUS_ICON_SPRITES))
      .toEqual(["status-stop", "status-caution", "status-note"]);
    for (const [name, rows] of Object.entries(STATUS_ICON_SPRITES)) {
      expect(rows, name).toHaveLength(16);
      for (const row of rows) expect(row, name).toHaveLength(16);
    }
    const names = allSprites().map(([n]) => n);
    expect(names).toContain("status-stop");
    expect(names).toContain("status-caution");
    expect(names).toContain("status-note");
  });
});

describe("mountStatusIcon", () => {
  it("adds the class, kind, role and label for each kind", () => {
    const labels = { stop: "Stop", caution: "Caution", note: "Note" };
    for (const kind of ["stop", "caution", "note"] as const) {
      const el = document.createElement("span");
      document.body.append(el);
      const icon = mountStatusIcon(el, kind);
      expect(icon.element).toBe(el);
      expect(icon.kind).toBe(kind);
      expect(el.classList.contains("osm-status-icon")).toBe(true);
      expect(el.dataset["kind"]).toBe(kind);
      expect(el.getAttribute("role")).toBe("img");
      expect(el.getAttribute("aria-label")).toBe(labels[kind]);
      icon.destroy();
    }
  });

  it("changes kind and label with set()", () => {
    const el = document.createElement("span");
    document.body.append(el);
    const icon = mountStatusIcon(el, "caution");
    icon.set("stop");
    expect(icon.kind).toBe("stop");
    expect(el.dataset["kind"]).toBe("stop");
    expect(el.getAttribute("aria-label")).toBe("Stop");
  });

  it("removes what it added and restores earlier attributes on destroy", () => {
    const el = document.createElement("span");
    el.className = "custom";
    el.setAttribute("aria-label", "My status");
    document.body.append(el);
    const icon = mountStatusIcon(el, "note");
    expect(el.className).toBe("custom osm-status-icon");
    expect(el.getAttribute("role")).toBe("img");
    expect(el.getAttribute("aria-label")).toBe("Note");

    icon.destroy();
    expect(el.className).toBe("custom");
    expect(el.hasAttribute("data-kind")).toBe(false);
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.getAttribute("aria-label")).toBe("My status");

    icon.destroy(); // idempotent
    expect(() => icon.set("stop")).toThrow(/destroyed/);
  });

  it("keeps an osm-status-icon class it found and rejects bad kinds", () => {
    const el = document.createElement("span");
    el.className = "osm-status-icon";
    document.body.append(el);
    const icon = mountStatusIcon(el, "stop");
    icon.destroy();
    expect(el.classList.contains("osm-status-icon")).toBe(true);

    const fresh = document.createElement("span");
    expect(() => mountStatusIcon(fresh, "nope" as never))
      .toThrow(TypeError);
    expect(fresh.className).toBe("");

    const once = mountStatusIcon(fresh, "stop");
    expect(() => mountStatusIcon(fresh, "caution"))
      .toThrow(/already has a status icon/);
    expect(() => once.set("bad" as never)).toThrow(TypeError);
    expect(fresh.dataset["kind"]).toBe("stop");
    once.destroy();
  });
});
