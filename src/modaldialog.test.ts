// @vitest-environment happy-dom
// happy-dom lays nothing out and draws nothing; getClientRects() is
// stubbed for the controls that need a box (the key handling skips
// hidden buttons), as in alert.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { showAlert } from "./alert.js";
import { MENU_SEPARATOR, handleDialogKey, mountPopup } from "./controls.js";
import { isModal, onModalChange } from "./modal.js";
import { showModalDialog } from "./modaldialog.js";
import type { OsmiumModalDialog } from "./modaldialog.js";
import { mountWindow } from "./window.js";

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const key = (target: EventTarget, k: string,
             init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", {
    key: k, bubbles: true, cancelable: true, ...init,
  });
  target.dispatchEvent(e);
  return e;
};
const visible = <T extends HTMLElement>(el: T): T => {
  el.getClientRects = () => [new DOMRect(0, 0, 60, 20)] as unknown as DOMRectList;
  return el;
};

let open: OsmiumModalDialog[] = [];
const show = (opts: Partial<Parameters<typeof showModalDialog>[0]> = {}) => {
  const d = showModalDialog({ title: "Save As", width: 321, height: 161,
                              ...opts });
  open.push(d);
  return d;
};

beforeEach(() => {
  document.body.textContent = "";
  document.body.style.cssText = "";
  vi.spyOn(console, "error").mockImplementation(() => {});
  Element.prototype.setPointerCapture ??= () => {};
});

afterEach(async () => {
  for (const d of open) d.close();
  open = [];
  await wait();
  vi.restoreAllMocks();
});

describe("showModalDialog", () => {
  it("draws a movable dialog box with content and no window boxes", () => {
    const d = show();
    expect(d.element.getAttribute("role")).toBe("dialog");
    expect(d.element.getAttribute("aria-modal")).toBe("true");
    expect(d.element.getAttribute("aria-label")).toBe("Save As");
    expect(d.element.classList.contains("osm-window")).toBe(true);
    expect(d.element.classList.contains("osm-modal-dialog")).toBe(true);
    expect(d.window.element).toBe(d.element);
    expect(d.window.content).toBe(d.content);
    expect(d.content.parentElement).toBe(d.element);
    expect(d.element.querySelector(".osm-title")?.textContent).toBe("Save As");
    expect(d.element.querySelector(".osm-close")).toBeNull();
    expect(d.element.querySelector(".osm-zoom")).toBeNull();
    expect(d.element.querySelector(".osm-collapse")).toBeNull();
    expect(d.element.style.width).toBe("321px");
    expect(d.element.style.height).toBe("161px");
    // Centered below the menu bar, a fifth down.
    expect([d.element.style.left, d.element.style.top]).toEqual(["351px", "121px"]);
    expect(d.closed).toBe(false);
  });

  it("throws for invalid options before touching the page", () => {
    expect(() => showModalDialog({ title: "X", width: 0, height: 10 }))
      .toThrow(RangeError);
    expect(() => showModalDialog({ title: "X", width: 10, height: -1 }))
      .toThrow(RangeError);
    expect(() => showModalDialog({ title: "X", width: 10, height: 10,
      position: "center" as never })).toThrow(TypeError);
    expect(() => showModalDialog({ title: "X", width: 10, height: 10,
      position: "parent" })).toThrow(/parent window/);
    expect(document.body.children.length).toBe(0);
    expect(isModal()).toBe(false);
  });

  it("blocks the page, dims the parent and restores both on close", async () => {
    const page = document.createElement("div");
    const input = document.createElement("input");
    page.append(input);
    document.body.append(page);
    input.focus();
    const seen = vi.fn();
    const unsubscribe = onModalChange(seen);
    const parentEl = document.createElement("div");
    document.body.append(parentEl);
    const parent = mountWindow(parentEl, { title: "Report", activation: "manual" });
    parent.setActive(true);
    const d = show({ parent, position: "parent" });
    expect(isModal()).toBe(true);
    expect(seen).toHaveBeenLastCalledWith(true);
    expect(page.inert).toBe(true);
    expect(parentEl.classList.contains("osm-inactive")).toBe(true);
    expect(d.element.inert).toBe(false);
    d.close();
    expect(d.closed).toBe(true);
    expect(isModal()).toBe(false);
    expect(seen).toHaveBeenLastCalledWith(false);
    expect(page.inert).toBe(false);
    expect(parentEl.classList.contains("osm-inactive")).toBe(false);
    expect(document.activeElement).toBe(input);
    d.close(); // again: nothing changes
    unsubscribe();
    parent.destroy();
  });

  it("calls onClose once and removes its layer and box", () => {
    const onClose = vi.fn();
    const d = show({ onClose });
    expect(document.querySelectorAll(".osm-modal-layer").length).toBe(1);
    d.close();
    d.close();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll(".osm-modal-dialog").length).toBe(0);
    expect(document.querySelectorAll(".osm-modal-layer").length).toBe(0);
  });

  it("traps Tab and Shift-Tab among its focusable controls", () => {
    const d = show();
    const a = visible(document.createElement("button"));
    const b = visible(document.createElement("button"));
    const field = visible(document.createElement("input"));
    const hidden = visible(document.createElement("button"));
    hidden.hidden = true;
    d.content.append(a, b, field, hidden);
    const tab = (shiftKey = false) => {
      const e = key(document.activeElement ?? d.element, "Tab", { shiftKey });
      expect(e.defaultPrevented).toBe(true);
    };
    tab();
    expect(document.activeElement).toBe(a);
    tab();
    expect(document.activeElement).toBe(b);
    tab();
    expect(document.activeElement).toBe(field);
    tab();
    expect(document.activeElement).toBe(a);
    tab(true);
    expect(document.activeElement).toBe(field);
  });

  it("binds Return and Escape like bindDialogKeys, including edit fields", async () => {
    const d = show();
    const ok = visible(document.createElement("button"));
    const cancel = visible(document.createElement("button"));
    d.content.append(ok, cancel);
    const done: string[] = [];
    const unbind = d.bindKeys(ok, cancel, {
      ok: () => done.push("ok"),
      cancel: () => done.push("cancel"),
    });
    expect(key(d.element, "Enter").defaultPrevented).toBe(true);
    await wait(160);
    expect(done).toEqual(["ok"]);
    expect(key(d.element, "Escape").defaultPrevented).toBe(true);
    await wait(160);
    expect(done).toEqual(["ok", "cancel"]);
    // Return typed in a one-line .osm-edit presses OK.
    const field = visible(document.createElement("input"));
    field.className = "osm-edit";
    d.content.append(field);
    field.focus();
    key(field, "Enter");
    await wait(160);
    expect(done).toEqual(["ok", "cancel", "ok"]);
    // A textarea keeps Return, and after unbind nothing presses.
    const area = visible(document.createElement("textarea"));
    d.content.append(area);
    area.focus();
    expect(key(area, "Enter").defaultPrevented).toBe(false);
    unbind();
    expect(key(d.element, "Escape").defaultPrevented).toBe(false);
  });

  it("keeps keys inside the dialog from page listeners", () => {
    const d = show();
    const box = d.content;
    const field = visible(document.createElement("input"));
    box.append(field);
    const seen = vi.fn();
    document.addEventListener("keydown", seen);
    key(field, "a");
    key(field, "ArrowDown");
    expect(seen).not.toHaveBeenCalled();
    document.removeEventListener("keydown", seen);
  });

  it("beeps for presses outside and swallows the click", () => {
    const onBeep = vi.fn();
    const d = show({ onBeep });
    const layer = document.querySelector<HTMLElement>(".osm-modal-layer")!;
    const e = new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, button: 0,
    });
    layer.dispatchEvent(e);
    expect(onBeep).toHaveBeenCalledTimes(1);
    expect(e.defaultPrevented).toBe(true);
    expect(d.closed).toBe(false);
  });

  it("drags by its title bar, kept inside the viewport", () => {
    const menubar = document.createElement("div");
    menubar.className = "osm-menubar";
    menubar.getBoundingClientRect = () => new DOMRect(0, 0, 1024, 20);
    document.body.append(menubar);
    const d = show();
    d.element.style.left = "100px";
    d.element.style.top = "80px";
    const bar = d.element.querySelector(".osm-titlebar")!;
    const at = (type: string, x: number, y: number) =>
      bar.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, button: 0, pointerId: 1,
        clientX: x, clientY: y,
      }));
    at("pointerdown", 110, 90);
    at("pointermove", 140, 70);
    expect([d.element.style.left, d.element.style.top]).toEqual(["130px", "60px"]);
    at("pointermove", 0, 0);
    expect([d.element.style.left, d.element.style.top]).toEqual(["0px", "20px"]);
    at("pointerup", 0, 0);
    // A resize afterwards keeps the dragged box in view.
    Object.defineProperty(window, "innerWidth", { value: 300, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 200, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(d.element.style.left).toBe("0px");
    expect(d.element.style.top).toBe("20px");
  });

  it("stacks with alerts, keeping the dialog blocked under an alert", async () => {
    const d = show();
    const a = showAlert({ kind: "note", message: "Over the dialog" });
    await wait();
    expect(a.element.classList.contains("osm-top")).toBe(true);
    expect(d.element.inert).toBe(true);
    a.close("ok");
    await a.result;
    await wait();
    expect(isModal()).toBe(true);
    expect(d.element.inert).toBe(false);
    expect(d.element.classList.contains("osm-top")).toBe(true);
    expect(document.activeElement).toBe(d.element);
  });

  it("skips invisible and inert controls and makes a radio group one stop", () => {
    const d = show();
    const options = visible(document.createElement("button"));
    options.textContent = "Options";
    const first = visible(document.createElement("input"));
    first.type = "radio"; first.name = "order"; first.value = "1";
    const second = visible(document.createElement("input"));
    second.type = "radio"; second.name = "order"; second.value = "2";
    second.checked = true;
    const save = visible(document.createElement("button"));
    save.textContent = "Save";
    const hidden = visible(document.createElement("button"));
    hidden.textContent = "Hidden";
    hidden.style.visibility = "hidden";
    const inertWrap = document.createElement("div");
    inertWrap.setAttribute("inert", "");
    const inert = visible(document.createElement("button"));
    inert.textContent = "Inert";
    inertWrap.append(inert);
    const cancel = visible(document.createElement("button"));
    cancel.textContent = "Cancel";
    d.content.append(options, first, second, save, hidden, inertWrap, cancel);

    const tab = (shiftKey = false) => {
      const e = key(document.activeElement ?? d.element, "Tab", { shiftKey });
      expect(e.defaultPrevented).toBe(true);
    };
    tab();
    expect(document.activeElement).toBe(options);
    tab();
    expect(document.activeElement).toBe(second);
    tab();
    expect(document.activeElement).toBe(save);
    tab();
    expect(document.activeElement).toBe(cancel);
    tab();
    expect(document.activeElement).toBe(options);
    tab(true);
    expect(document.activeElement).toBe(cancel);
    cancel.focus();
    tab(true);
    expect(document.activeElement).toBe(save);

    // With none checked, the first radio of the group is its stop.
    second.checked = false;
    options.focus();
    tab();
    expect(document.activeElement).toBe(first);
  });

  it("cancels on Escape from a focused button or radio, keeping native Enter", async () => {
    const d = show();
    const ok = visible(document.createElement("button"));
    const cancel = visible(document.createElement("button"));
    const radio = visible(document.createElement("input"));
    radio.type = "radio"; radio.name = "choice";
    d.content.append(ok, cancel, radio);
    const done: string[] = [];
    d.bindKeys(ok, cancel, {
      ok: () => done.push("ok"),
      cancel: () => done.push("cancel"),
    });
    ok.focus();
    const enter = key(ok, "Enter");
    expect(enter.defaultPrevented).toBe(false);
    expect(done).toEqual([]);
    const esc = key(ok, "Escape");
    expect(esc.defaultPrevented).toBe(true);
    await wait(160);
    expect(done).toEqual(["cancel"]);
    radio.focus();
    const escRadio = key(radio, "Escape");
    expect(escRadio.defaultPrevented).toBe(true);
    await wait(160);
    expect(done).toEqual(["cancel", "cancel"]);
    ok.focus();
    const cmdPeriod = key(ok, ".", { metaKey: true });
    expect(cmdPeriod.defaultPrevented).toBe(true);
    await wait(160);
    expect(done).toEqual(["cancel", "cancel", "cancel"]);

    // A target handler that prevents Escape keeps its key.
    const guard = (e: KeyboardEvent) => { if (e.key === "Escape") e.preventDefault(); };
    ok.addEventListener("keydown", guard);
    expect(key(ok, "Escape").defaultPrevented).toBe(true); // guard prevented
    await wait(160);
    expect(done).toEqual(["cancel", "cancel", "cancel"]);
    ok.removeEventListener("keydown", guard);
  });

  it("cancels on Escape from a button after a stacked alert closes", async () => {
    const d = show();
    const ok = visible(document.createElement("button"));
    const cancel = visible(document.createElement("button"));
    d.content.append(ok, cancel);
    const done: string[] = [];
    d.bindKeys(ok, cancel, {
      ok: () => done.push("ok"),
      cancel: () => done.push("cancel"),
    });
    ok.focus();
    const a = showAlert({ kind: "note", message: "Over the dialog" });
    await wait();
    a.close("ok");
    await a.result;
    await wait();
    expect(document.activeElement).toBe(ok);
    const e = key(document.activeElement!, "Escape");
    expect(e.defaultPrevented).toBe(true);
    await wait(160);
    expect(done).toEqual(["cancel"]);
  });

  it("keeps a pop-up menu inside the dialog above and interactive", async () => {
    const d = show();
    const btn = visible(document.createElement("button"));
    d.content.append(btn);
    const chosen: number[] = [];
    const popup = mountPopup(btn, {
      items: ["One", "Two", MENU_SEPARATOR, "Three"], selected: 0,
      onChange: (i) => chosen.push(i),
    });
    key(btn, "ArrowDown");
    const menu = document.querySelector<HTMLElement>(".osm-menu")!;
    expect(menu).not.toBeNull();
    expect(menu.parentElement).toBe(d.element);
    expect(menu.inert).toBe(false);
    expect(document.activeElement).toBe(menu);
    key(menu, "Escape");
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(d.closed).toBe(false);
    expect(isModal()).toBe(true);

    key(btn, "ArrowDown");
    const again = document.querySelector<HTMLElement>(".osm-menu")!;
    key(again, "End");
    key(again, "Enter");
    await wait(150);
    expect(chosen).toEqual([3]);
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(d.closed).toBe(false);

    key(btn, "ArrowDown");
    expect(document.querySelector(".osm-menu")).not.toBeNull();
    const a = showAlert({ kind: "note", message: "Over the dialog" });
    await wait();
    expect(document.querySelector(".osm-menu")).toBeNull();
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    a.close("ok");
    await a.result;
    await wait();
    expect(d.closed).toBe(false);
    popup.destroy();
  });

  it("handles window keys only while the dialog is on top", () => {
    const d = show();
    const ok = visible(document.createElement("button"));
    d.content.append(ok);
    const done: string[] = [];
    d.bindKeys(ok, null, { ok: () => done.push("ok") });
    const e = key(document.body, "Enter");
    expect(e.defaultPrevented).toBe(true);
    expect(done).toEqual([]);
    return wait(160).then(() => expect(done).toEqual(["ok"]));
  });
});

describe("handleDialogKey", () => {
  it("leaves a prevented Return alone and ignores repeat", () => {
    const ok = visible(document.createElement("button"));
    const act = vi.fn();
    const e = key(document.body, "Enter");
    e.preventDefault();
    handleDialogKey(e, ok, null, { ok: act });
    const r = key(document.body, "Enter", { repeat: true });
    handleDialogKey(r, ok, null, { ok: act });
    return wait(160).then(() => expect(act).not.toHaveBeenCalled());
  });
});
