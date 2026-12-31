// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const key = (el: Element, k: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true,
  }));

/** Load two independent copies of the library (as two bundled scripts in
 * one page would) against the same document. */
async function twoCopies() {
  vi.resetModules();
  const A = await import("./index.js");
  vi.resetModules();
  const B = await import("./index.js");
  return { A, B };
}

function popupButton(): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "osm-popup";
  document.body.append(b);
  return b;
}

beforeEach(() => {
  document.body.textContent = "";
  Element.prototype.setPointerCapture ??= () => {};
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await wait();
  vi.restoreAllMocks();
});

describe("two copies share open menus", () => {
  it("sees the other copy's open pop-up and closes it with an alert", async () => {
    const { A, B } = await twoCopies();
    const popup = A.mountPopup(popupButton(), {
      items: ["One", "Two"], selected: 0, onChange: () => {},
    });
    try {
      key(document.querySelector(".osm-popup")!, "ArrowDown");
      expect(A.isMenuOpen()).toBe(true);
      expect(B.isMenuOpen()).toBe(true);
      const alert = B.showAlert({ kind: "caution", message: "Heads up" });
      expect(document.querySelector(".osm-menu")).toBeNull();
      expect(A.isMenuOpen()).toBe(false);
      expect(B.isMenuOpen()).toBe(false);
      alert.close();
      await wait();
    } finally {
      popup.destroy();
    }
  });

  it("closes either copy's menu from either copy's alert and context menu", async () => {
    const { A, B } = await twoCopies();
    const btn = popupButton();
    const aPop = A.mountPopup(btn, {
      items: ["One", "Two"], selected: 0, onChange: () => {},
    });
    const bBtn = popupButton();
    const bPop = B.mountPopup(bBtn, {
      items: ["One", "Two"], selected: 0, onChange: () => {},
    });
    try {
      // B's pop-up, A's alert.
      key(bBtn, "ArrowDown");
      expect(A.isMenuOpen()).toBe(true);
      let alert = A.showAlert({ kind: "note", message: "From A" });
      expect(document.querySelector(".osm-menu")).toBeNull();
      expect(B.isMenuOpen()).toBe(false);
      alert.close();
      await wait();

      // A's contextual menu, B's alert.
      const ctx = A.showContextMenu({ x: 20, y: 20 }, [
        { title: "Archive", action: () => {} },
      ]);
      expect(ctx.open).toBe(true);
      expect(B.isMenuOpen()).toBe(true);
      alert = B.showAlert({ kind: "stop", message: "From B" });
      expect(ctx.open).toBe(false);
      expect(document.querySelector(".osm-menu")).toBeNull();
      expect(A.isMenuOpen()).toBe(false);
      alert.close();
      await wait();

      // A's pop-up, B's alert.
      key(btn, "ArrowDown");
      expect(A.isMenuOpen()).toBe(true);
      alert = B.showAlert({ kind: "caution", message: "Closing A's pop-up" });
      expect(document.querySelector(".osm-menu")).toBeNull();
      expect(A.isMenuOpen()).toBe(false);
      alert.close();
      await wait();
    } finally {
      aPop.destroy();
      bPop.destroy();
    }
  });

  it("forgets a closed pop-up and survives repeated opening and cleanup", async () => {
    const { A, B } = await twoCopies();
    const btn = popupButton();
    const popup = A.mountPopup(btn, {
      items: ["One", "Two"], selected: 0, onChange: () => {},
    });
    try {
      for (let i = 0; i < 3; i++) {
        key(btn, "ArrowDown");
        expect(B.isMenuOpen()).toBe(true);
        const menu = document.querySelector(".osm-menu")!;
        key(menu, "Escape"); // closes through the pop-up's own closer
        expect(B.isMenuOpen()).toBe(false);
        expect(document.querySelector(".osm-menu")).toBeNull();

        // A closed pop-up leaves no closer an alert could call.
        const alert = B.showAlert({ kind: "note", message: "Nothing to close" });
        expect(A.isMenuOpen()).toBe(false);
        expect(document.querySelector(".osm-menu")).toBeNull();
        alert.close();
        await wait();
        expect(B.isMenuOpen()).toBe(false);
      }
      key(btn, "ArrowDown");
      expect(B.isMenuOpen()).toBe(true);
      popup.destroy();
      expect(B.isMenuOpen()).toBe(false);
      expect(document.querySelector(".osm-menu")).toBeNull();
    } finally {
      popup.destroy();
    }
  });

  it("uses a fresh registry on a fresh document", async () => {
    const { A, B } = await twoCopies();
    const btn = popupButton();
    const popup = A.mountPopup(btn, {
      items: ["One", "Two"], selected: 0, onChange: () => {},
    });
    try {
      key(btn, "ArrowDown");
      expect(A.isMenuOpen()).toBe(true);
      expect(B.isMenuOpen()).toBe(true);

      const fresh = document.implementation.createHTMLDocument("fresh");
      vi.stubGlobal("document", fresh);
      expect(A.isMenuOpen()).toBe(false);
      expect(B.isMenuOpen()).toBe(false);

      const freshBtn = fresh.createElement("button");
      freshBtn.type = "button";
      fresh.body.append(freshBtn);
      const freshPop = B.mountPopup(freshBtn, {
        items: ["One", "Two"], selected: 0, onChange: () => {},
      });
      freshBtn.dispatchEvent(new KeyboardEvent("keydown", {
        key: "ArrowDown", bubbles: true, cancelable: true,
      }));
      expect(A.isMenuOpen()).toBe(true);
      expect(B.isMenuOpen()).toBe(true);
      freshPop.destroy();
      expect(A.isMenuOpen()).toBe(false);
      expect(B.isMenuOpen()).toBe(false);

      vi.unstubAllGlobals();
      expect(A.isMenuOpen()).toBe(true);
      expect(B.isMenuOpen()).toBe(true);
    } finally {
      vi.unstubAllGlobals();
      popup.destroy();
    }
  });
});
