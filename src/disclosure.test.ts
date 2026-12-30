// @vitest-environment happy-dom
// Disclosure triangle behaviour: native button by default, click and
// arrow keys toggle aria-expanded and call onToggle; destroy restores
// the attributes and class the mount added.
import { beforeEach, describe, expect, it } from "vitest";
import { CONTROL_SPRITES } from "./controlsprites.js";
import { mountDisclosure } from "./disclosure.js";

const key = (el: Element, k: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init,
  }));

describe("mountDisclosure", () => {
  beforeEach(() => { document.body.textContent = ""; });

  it("wires a native button and reports toggles", () => {
    const b = document.createElement("button");
    b.textContent = "Show Item Information";
    document.body.append(b);
    const seen: boolean[] = [];
    const d = mountDisclosure(b, { onToggle: (open) => seen.push(open) });
    expect(b.classList.contains("osm-disclosure")).toBe(true);
    expect(b.type).toBe("button");
    expect(b.getAttribute("aria-expanded")).toBe("false");
    expect(d.open).toBe(false);
    b.click();
    expect(d.open).toBe(true);
    expect(b.getAttribute("aria-expanded")).toBe("true");
    b.click();
    expect(d.open).toBe(false);
    expect(seen).toEqual([true, false]);
    d.setOpen(true, false);
    expect(d.open).toBe(true);
    expect(b.getAttribute("aria-expanded")).toBe("true");
    expect(seen).toEqual([true, false]);
    d.setOpen(true);
    expect(seen).toEqual([true, false]);
  });

  it("opens with ArrowRight and closes with ArrowLeft, with or without Command", () => {
    const b = document.createElement("button");
    document.body.append(b);
    const seen: boolean[] = [];
    const d = mountDisclosure(b, { onToggle: (open) => seen.push(open) });
    key(b, "ArrowRight");
    expect(d.open).toBe(true);
    key(b, "ArrowRight"); // already open: nothing
    expect(seen).toEqual([true]);
    key(b, "ArrowLeft");
    expect(d.open).toBe(false);
    key(b, "ArrowLeft");
    expect(seen).toEqual([true, false]);
    key(b, "ArrowRight", { metaKey: true });
    expect(d.open).toBe(true);
    key(b, "ArrowLeft", { metaKey: true });
    expect(d.open).toBe(false);
    expect(seen).toEqual([true, false, true, false]);
  });

  it("starts from open or an existing aria-expanded", () => {
    const a = document.createElement("button");
    a.setAttribute("aria-expanded", "true");
    document.body.append(a);
    expect(mountDisclosure(a).open).toBe(true);
    const b = document.createElement("button");
    document.body.append(b);
    expect(mountDisclosure(b, { open: true }).open).toBe(true);
    expect(b.getAttribute("aria-expanded")).toBe("true");
  });

  it("supports a non-button element with role and keyboard activation", () => {
    const s = document.createElement("span");
    s.textContent = "Details";
    document.body.append(s);
    const seen: boolean[] = [];
    const d = mountDisclosure(s, { onToggle: (open) => seen.push(open) });
    expect(s.getAttribute("role")).toBe("button");
    expect(s.tabIndex).toBe(0);
    s.click();
    expect(d.open).toBe(true);
    const enter = new KeyboardEvent("keydown", {
      key: "Enter", bubbles: true, cancelable: true,
    });
    s.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(d.open).toBe(false);
    key(s, " ", { repeat: true });
    expect(d.open).toBe(false);
    key(s, " ");
    expect(d.open).toBe(true);
    expect(seen).toEqual([true, false, true]);
  });

  it("ignores a disabled control", () => {
    const b = document.createElement("button");
    b.disabled = true;
    document.body.append(b);
    const seen: boolean[] = [];
    const d = mountDisclosure(b, { onToggle: (open) => seen.push(open) });
    b.click();
    key(b, "ArrowRight");
    expect(d.open).toBe(false);
    expect(seen).toEqual([]);
  });

  it("restores everything it added on destroy", () => {
    const b = document.createElement("button");
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("type", "submit");
    document.body.append(b);
    const d = mountDisclosure(b);
    expect(b.classList.contains("osm-disclosure")).toBe(true);
    d.destroy();
    expect(b.classList.contains("osm-disclosure")).toBe(false);
    expect(b.getAttribute("aria-expanded")).toBe("false");
    expect(b.getAttribute("type")).toBe("submit");
    expect(() => d.setOpen(true)).toThrow(/destroyed/);
    b.click();
    expect(b.getAttribute("aria-expanded")).toBe("false");
    d.destroy(); // again: nothing

    const s = document.createElement("span");
    s.setAttribute("role", "link");
    s.tabIndex = -1;
    document.body.append(s);
    const d2 = mountDisclosure(s);
    expect(s.getAttribute("role")).toBe("button");
    expect(s.tabIndex).toBe(0);
    d2.destroy();
    expect(s.getAttribute("role")).toBe("link");
    expect(s.tabIndex).toBe(-1);
    expect(s.hasAttribute("aria-expanded")).toBe(false);
  });
});

describe("disclosure triangle sprites", () => {
  it("are 10 x 10 grids for both directions and the dimmed pair", () => {
    for (const name of ["disclosure-right", "disclosure-down",
                        "disclosure-right-dimmed",
                        "disclosure-down-dimmed"]) {
      const rows = CONTROL_SPRITES[name]!;
      expect(rows, name).toHaveLength(10);
      expect(rows.every((r) => r.length === 10), name).toBe(true);
    }
    // The normal pair uses the accent fill and black outline; the
    // dimmed pair has no black or white.
    expect(CONTROL_SPRITES["disclosure-right"]!.join("")).toContain("q");
    expect(CONTROL_SPRITES["disclosure-down"]!.join("")).toContain("q");
    expect(CONTROL_SPRITES["disclosure-right-dimmed"]!.join(""))
      .not.toMatch(/[0f]/);
  });
});
