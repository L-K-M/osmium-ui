// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountList } from "./controls.js";

const ROW_H = 16;

/** A press and release at `y` in the list's view. happy-dom lays
 * nothing out, so the view sits at the origin. */
function tap(view: Element, y: number, pointerType = "touch"): void {
  for (const type of ["pointerdown", "pointerup"]) {
    view.dispatchEvent(new PointerEvent(type, {
      bubbles: true, button: 0, pointerId: 1, pointerType,
      clientX: 10, clientY: y,
    }));
  }
}

const settle = () => new Promise((r) => setTimeout(r, 150));

function mount() {
  const host = document.createElement("div");
  document.body.append(host);
  const picked: number[] = [];
  const list = mountList(host, {
    rowHeight: ROW_H, label: "Items", onSelect: (i) => picked.push(i),
  });
  list.setRows(Array.from({ length: 20 }, (_, i) => {
    const r = document.createElement("div");
    r.textContent = `Item ${i}`;
    return r;
  }));
  const view = host.querySelector(".osm-list-view")!;
  return { list, view, picked };
}

describe("mountList", () => {
  beforeEach(() => {
    document.body.textContent = "";
    // happy-dom has no pointer capture; the list only needs it to exist.
    Element.prototype.setPointerCapture ??= () => {};
  });

  it("selects a tapped row", async () => {
    const { list, view, picked } = mount();
    await settle();
    tap(view, 2 * ROW_H + 4);
    expect(picked).toEqual([2]);
    expect(list.selected).toBe(2);
  });

  it("treats a tap that stops a scroll as only stopping it", async () => {
    const { list, view, picked } = mount();
    await settle();
    // A flick: the view scrolls every frame and is still scrolling when
    // the finger lands.
    view.dispatchEvent(new Event("scroll"));
    view.dispatchEvent(new Event("scroll"));
    tap(view, 4 * ROW_H + 4);
    expect(picked).toEqual([]);
    expect(list.selected).toBe(-1);

    // Once the list has come to rest, taps select again.
    await settle();
    tap(view, 4 * ROW_H + 4);
    expect(picked).toEqual([4]);
  });

  it("lets a tap through after a single scroll, such as a reveal", async () => {
    const { view, picked } = mount();
    await settle();
    view.dispatchEvent(new Event("scroll"));
    tap(view, 5 * ROW_H + 4);
    expect(picked).toEqual([5]);
  });

  it("still selects on a mouse press while the list scrolls", async () => {
    const { view, picked } = mount();
    await settle();
    view.dispatchEvent(new Event("scroll"));
    view.dispatchEvent(new Event("scroll"));
    tap(view, 3 * ROW_H + 4, "mouse");
    expect(picked).toEqual([3]);
  });

  it("keeps focus on the list when a focused row control leaves", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const list = mountList(host, { rowHeight: ROW_H, label: "Items" });
    const button = document.createElement("button");
    button.textContent = "Go";
    const row = document.createElement("div");
    row.append(button);
    const other = document.createElement("div");
    other.textContent = "Other";
    list.setRows([row, other]);
    button.focus();
    expect(document.activeElement).toBe(button);
    list.setRows([other]);
    expect(document.activeElement).toBe(host);

    // A control in a kept row keeps its own focus.
    const keptButton = document.createElement("button");
    keptButton.textContent = "Stay";
    const keptRow = document.createElement("div");
    keptRow.append(keptButton);
    list.setRows([keptRow]);
    keptButton.focus();
    list.setRows([keptRow]);
    expect(document.activeElement).toBe(keptButton);
  });

  it("leaves keys aimed at controls inside rows alone", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const opened: number[] = [];
    const list = mountList(host, {
      rowHeight: ROW_H, label: "Items", onOpen: (i) => opened.push(i),
    });
    const row0 = document.createElement("div");
    row0.textContent = "A B";
    const button = document.createElement("button");
    button.textContent = "Go";
    const row1 = document.createElement("div");
    row1.append(button);
    const input = document.createElement("input");
    input.type = "text";
    const row2 = document.createElement("div");
    row2.append(input);
    list.setRows([row0, row1, row2], { keep: 0 });

    // The native button keeps Return, Space and its click.
    button.focus();
    for (const k of ["Enter", " "]) {
      const e = new KeyboardEvent("keydown", {
        key: k, bubbles: true, cancelable: true,
      });
      button.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    }
    expect(opened).toEqual([]);
    expect(list.selected).toBe(0);

    // After typing in the host, Space on the button is still the button's.
    host.focus();
    host.dispatchEvent(new KeyboardEvent("keydown", {
      key: "a", bubbles: true, cancelable: true,
    }));
    button.focus();
    const space = new KeyboardEvent("keydown", {
      key: " ", bubbles: true, cancelable: true,
    });
    button.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(false);

    // Arrow keys while typing in a field move the caret, not the list.
    input.focus();
    const arrow = new KeyboardEvent("keydown", {
      key: "ArrowDown", bubbles: true, cancelable: true,
    });
    input.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(false);
    expect(list.selected).toBe(0);

    // An event a nested control already handled is left alone.
    const handled = new KeyboardEvent("keydown", {
      key: "ArrowDown", bubbles: true, cancelable: true,
    });
    handled.preventDefault();
    host.dispatchEvent(handled);
    expect(list.selected).toBe(0);
  });

  it("opens with Return and types spaces, ignoring IME composition", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const opened: number[] = [];
    const list = mountList(host, {
      rowHeight: ROW_H, label: "Items", onOpen: (i) => opened.push(i),
    });
    const rows = ["A B", "A C"].map((name) => {
      const r = document.createElement("div");
      r.textContent = name;
      return r;
    });
    list.setRows(rows);
    list.select(0);
    host.focus();
    const enter = new KeyboardEvent("keydown", {
      key: "Enter", bubbles: true, cancelable: true,
    });
    host.dispatchEvent(enter);
    expect(opened).toEqual([0]);
    expect(enter.defaultPrevented).toBe(true);

    // A space is part of a typed name, not a page scroll.
    const now = vi.spyOn(Date, "now").mockReturnValue(10_000);
    for (const ch of "a c")
      host.dispatchEvent(new KeyboardEvent("keydown", {
        key: ch, bubbles: true, cancelable: true,
      }));
    expect(list.selected).toBe(1);
    now.mockReturnValue(20_000);
    const ime = new KeyboardEvent("keydown", {
      key: "a", bubbles: true, cancelable: true, isComposing: true,
    });
    host.dispatchEvent(ime);
    expect(list.selected).toBe(1);
    expect(ime.defaultPrevented).toBe(false);
    now.mockRestore();
  });
});

describe("mountList's destroy", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("destroys its scroll bars, stops observing and cleans the host", () => {
    // Every ResizeObserver the list makes, and whether it was let go.
    const made: { targets: Node[]; disconnected: boolean }[] = [];
    vi.stubGlobal("ResizeObserver", class {
      private readonly rec = { targets: [] as Node[], disconnected: false };
      constructor() { made.push(this.rec); }
      observe(target: Node) { this.rec.targets.push(target); }
      unobserve() {}
      disconnect() { this.rec.disconnected = true; }
    });
    document.body.textContent = "";
    const host = document.createElement("div");
    document.body.append(host);
    const picked: number[] = [];
    const list = mountList(host, {
      rowHeight: ROW_H, label: "Items", onSelect: (i) => picked.push(i),
      scrollbars: "both",
    });
    list.setEmpty("No items"); // centered: observed too
    list.setRows([document.createElement("div"),
                  document.createElement("div")]);
    // Two scroll bars and the placeholder.
    expect(made).toHaveLength(3);

    list.destroy();
    expect(made.every((o) => o.disconnected)).toBe(true);
    expect(host.children.length).toBe(0);
    expect(host.className).toBe("");
    for (const name of ["role", "aria-label", "tabindex"])
      expect(host.hasAttribute(name)).toBe(false);
    host.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    expect(picked).toEqual([]);
    expect(() => list.setRows([])).toThrow(/destroyed/);
    expect(() => list.select(1)).toThrow(/destroyed/);
    expect(() => list.setEmpty("")).toThrow(/destroyed/);
    list.destroy(); // again: nothing to do
  });
});
