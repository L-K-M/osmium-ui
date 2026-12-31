// @vitest-environment happy-dom
// The text view's behavior: TextEdit-style undo groups, read-only
// documents, the length limit, the clipboard commands' honest failures
// and the outline geometry. happy-dom lays nothing out, so edits are
// driven the way the browser reports them (beforeinput, the change,
// input) and the rendered view is checked against SimpleText captures
// in a real engine instead.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  highlightBands, mountTextView, outlineRects, trimTrailingSpace,
} from "./textview.js";
import type { OsmiumTextView, TextViewOptions } from "./textview.js";

function mount(opts: Partial<TextViewOptions> = {}) {
  const host = document.createElement("div");
  document.body.append(host);
  const view = mountTextView(host, { label: "Doc", ...opts });
  return { host, view, ta: view.textarea };
}

/** Type `text` at the selection the way the browser reports it. */
function type(ta: HTMLTextAreaElement, text: string,
              inputType = "insertText"): boolean {
  const e = new InputEvent("beforeinput", {
    inputType, data: text, cancelable: true, bubbles: true,
  });
  if (!ta.dispatchEvent(e)) return false;
  const s = ta.selectionStart, t = ta.selectionEnd;
  ta.value = ta.value.slice(0, s) + text + ta.value.slice(t);
  ta.setSelectionRange(s + text.length, s + text.length);
  ta.dispatchEvent(new InputEvent("input", { inputType, data: text }));
  return true;
}

function backspace(ta: HTMLTextAreaElement): void {
  if (!ta.dispatchEvent(new InputEvent("beforeinput", {
    inputType: "deleteContentBackward", cancelable: true,
  }))) return;
  const s = ta.selectionStart;
  ta.value = ta.value.slice(0, s - 1) + ta.value.slice(s);
  ta.setSelectionRange(s - 1, s - 1);
  ta.dispatchEvent(new InputEvent("input", {
    inputType: "deleteContentBackward",
  }));
}

/** An input method's composition at the selection, as Chromium reports
 * it: each step replaces the marked text, which the selection covers
 * when the step's beforeinput (not cancelable) comes; the last step
 * commits. */
function compose(ta: HTMLTextAreaElement, steps: readonly string[]): void {
  const at = ta.selectionStart;
  let marked = ta.selectionEnd - at;
  ta.dispatchEvent(new CompositionEvent("compositionstart", { data: "" }));
  for (const text of steps) {
    ta.setSelectionRange(at, Math.min(at + marked, ta.value.length));
    ta.dispatchEvent(new InputEvent("beforeinput", {
      inputType: "insertCompositionText", data: text, cancelable: false,
      bubbles: true,
    }));
    const s = ta.selectionStart, t = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(t);
    ta.setSelectionRange(s + text.length, s + text.length);
    marked = text.length;
    ta.dispatchEvent(new InputEvent("input", {
      inputType: "insertCompositionText", data: text, isComposing: true,
    }));
  }
  ta.dispatchEvent(new CompositionEvent("compositionend", {
    data: steps.at(-1) ?? "",
  }));
}

const keydown = (ta: HTMLElement, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", {
    key, bubbles: true, cancelable: true, ...init,
  });
  ta.dispatchEvent(e);
  return e;
};

describe("mountTextView", () => {
  beforeEach(() => {
    document.body.textContent = "";
    Element.prototype.setPointerCapture ??= () => {};
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("builds the view: text area, strip and a hidden scroll bar", () => {
    const { host, ta, view } = mount({ text: "Hello" });
    expect(host.classList.contains("osm-textview")).toBe(true);
    expect(ta.getAttribute("aria-label")).toBe("Doc");
    expect(ta.value).toBe("Hello");
    expect(host.dataset["font"]).toBe("geneva-12");
    expect(host.dataset["mode"]).toBe("editable");
    expect(host.querySelector(".osm-textview-strip")).not.toBeNull();
    expect(host.querySelector(".osm-scrollbar")!.getAttribute("aria-hidden"))
      .toBe("true");
    expect(view.canUndo).toBe(false);
  });

  it("rejects unknown modes and fonts", () => {
    expect(() => mount({ mode: "locked" as never })).toThrow(/mode/);
    expect(() => mount({ font: "toString" as never })).toThrow(/font/);
    const { view } = mount();
    expect(() => view.setFont("monaco-9" as never)).toThrow(/font/);
    expect(view.font).toBe("geneva-12");
  });

  it("undoes a run of typing as one edit, and redoes it", () => {
    const { ta, view } = mount({ text: "Hi" });
    ta.setSelectionRange(2, 2);
    type(ta, " t");
    type(ta, "here");
    backspace(ta);
    expect(ta.value).toBe("Hi ther");
    view.undo();
    expect(ta.value).toBe("Hi");
    expect([ta.selectionStart, ta.selectionEnd]).toEqual([2, 2]);
    view.undo();
    expect(ta.value).toBe("Hi ther");
  });

  it("starts a new edit when the caret moves or a paste comes", () => {
    const { ta, view } = mount({ text: "ab" });
    ta.setSelectionRange(2, 2);
    type(ta, "c");
    ta.setSelectionRange(0, 0);
    type(ta, "x");
    view.undo();
    expect(ta.value).toBe("abc");
    view.undo();
    type(ta, "y", "insertFromPaste");
    expect(ta.value).toBe("xyabc");
    view.undo();
    expect(ta.value).toBe("xabc");
  });

  it("routes Command-Z and the browser's Undo to its own undo", () => {
    const { ta } = mount({ text: "" });
    type(ta, "abc");
    const e = keydown(ta, "z", { ctrlKey: true });
    expect(e.defaultPrevented).toBe(true);
    expect(ta.value).toBe("");
    // Shift-Command-Z redoes only after an undo.
    keydown(ta, "Z", { metaKey: true, shiftKey: true });
    expect(ta.value).toBe("abc");
    keydown(ta, "Z", { metaKey: true, shiftKey: true });
    expect(ta.value).toBe("abc");
    const undo = new InputEvent("beforeinput", {
      inputType: "historyUndo", cancelable: true,
    });
    ta.dispatchEvent(undo);
    expect(undo.defaultPrevented).toBe(true);
    expect(ta.value).toBe("");
    ta.dispatchEvent(new InputEvent("beforeinput", {
      inputType: "historyRedo", cancelable: true,
    }));
    expect(ta.value).toBe("abc");
  });

  it("takes Control-Y as redo only where Control is the command key", () => {
    const platform = vi.spyOn(navigator, "platform", "get");
    platform.mockReturnValue("Win32");
    const { ta, view } = mount({ text: "" });
    type(ta, "abc");
    // Nothing to redo: the browser keeps the key.
    expect(keydown(ta, "y", { ctrlKey: true }).defaultPrevented).toBe(false);
    view.undo();
    expect(keydown(ta, "y", { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(ta.value).toBe("abc");
    view.undo();
    expect(keydown(ta, "y", { metaKey: true }).defaultPrevented).toBe(false);
    // On a Mac, Command-Y (Safari's History) and Control-Y are the
    // browser's.
    platform.mockReturnValue("MacIntel");
    expect(keydown(ta, "y", { metaKey: true }).defaultPrevented).toBe(false);
    expect(keydown(ta, "y", { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(ta.value).toBe("");
    // So is it in a read-only view.
    platform.mockReturnValue("Win32");
    view.setMode("read-only");
    expect(keydown(ta, "y", { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it("keeps a read-only view's text from the browser's Undo", () => {
    // WebKit sends historyUndo to a read-only text area (Edit > Undo).
    const { ta, view } = mount({ text: "" });
    type(ta, "abc");
    view.setMode("read-only");
    for (const inputType of ["historyUndo", "historyRedo"]) {
      const e = new InputEvent("beforeinput", { inputType, cancelable: true });
      ta.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(true);
      expect(ta.value).toBe("abc");
    }
  });

  it("takes an overflow back to the text just before it", () => {
    // A text set past maxLength, after edits to an earlier one: a clear
    // that leaves it past the limit goes back to this text, not to the
    // state before the last edit of the earlier one.
    const onLimit = vi.fn();
    const { ta, view } = mount({ text: "ab", maxLength: 5, onLimit });
    ta.setSelectionRange(2, 2);
    type(ta, "c");
    view.setText("0123456789");
    ta.setSelectionRange(0, 2);
    view.clear();
    expect(ta.value).toBe("0123456789");
    expect(onLimit).toHaveBeenCalledTimes(1);
  });

  it("forgets undo on setText and reports edits to onChange", () => {
    const onChange = vi.fn();
    const { ta, view } = mount({ onChange });
    type(ta, "x");
    expect(onChange).toHaveBeenCalledTimes(1);
    view.setText("new\ntext");
    expect(view.canUndo).toBe(false);
    expect([ta.selectionStart, ta.selectionEnd]).toEqual([0, 0]);
    expect(onChange).toHaveBeenCalledTimes(1);
    view.undo();
    expect(ta.value).toBe("new\ntext");
  });

  it("reports to onChange only edits that change the text", () => {
    const onChange = vi.fn();
    const { ta, view } = mount({ text: "ab", maxLength: 3, onChange });
    ta.setSelectionRange(2, 2);
    type(ta, "c");
    backspace(ta);
    expect(onChange).toHaveBeenCalledTimes(2);
    // Undo takes back "c" and its deletion together: the same text.
    view.undo();
    expect(ta.value).toBe("ab");
    expect(onChange).toHaveBeenCalledTimes(2);
    // An overflow the view takes back leaves the text as it was.
    ta.dispatchEvent(new InputEvent("beforeinput", {
      inputType: "insertReplacementText", data: "abcd", cancelable: false,
    }));
    ta.value = "abcd";
    ta.dispatchEvent(new InputEvent("input", {
      inputType: "insertReplacementText",
    }));
    expect(ta.value).toBe("ab");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("refuses typing past maxLength and says so", () => {
    const onLimit = vi.fn();
    const { ta } = mount({ text: "abcd", maxLength: 5, onLimit });
    ta.setSelectionRange(4, 4);
    expect(type(ta, "e")).toBe(true);
    expect(type(ta, "f")).toBe(false);
    expect(ta.value).toBe("abcde");
    expect(onLimit).toHaveBeenCalledTimes(1);
    // Replacing a selection may keep the length.
    ta.setSelectionRange(0, 2);
    expect(type(ta, "XY")).toBe(true);
    expect(ta.value).toBe("XYcde");
  });

  it("takes back an input method's overflow it couldn't cancel", () => {
    const onLimit = vi.fn();
    const { ta } = mount({ text: "ab", maxLength: 3, onLimit });
    ta.setSelectionRange(2, 2);
    ta.dispatchEvent(new InputEvent("beforeinput", {
      inputType: "insertCompositionText", data: "cd", cancelable: false,
    }));
    ta.value = "abcd";
    ta.dispatchEvent(new InputEvent("input", {
      inputType: "insertCompositionText",
    }));
    expect(ta.value).toBe("ab");
    expect(onLimit).toHaveBeenCalledTimes(1);
  });

  it("undoes an input method's composition as one edit", () => {
    const onChange = vi.fn();
    const { ta, view } = mount({ text: "abc ", onChange });
    ta.setSelectionRange(4, 4);
    compose(ta, ["n", "に", "にh", "にほ", "にほn", "にほん", "日本"]);
    expect(ta.value).toBe("abc 日本");
    expect(onChange).toHaveBeenCalledTimes(1);
    view.undo();
    expect(ta.value).toBe("abc ");
    view.undo();
    expect(ta.value).toBe("abc 日本");
  });

  it("rejects a composition past maxLength as a whole", () => {
    const onLimit = vi.fn();
    const changes: string[] = [];
    const { ta, view } = mount({
      text: "ab", maxLength: 4, onLimit,
      onChange: () => changes.push(ta.value),
    });
    ta.setSelectionRange(2, 2);
    type(ta, "c");
    compose(ta, ["x", "xy", "xyz", "XYZ"]);
    // Back to the text before the composition: one onLimit, and no
    // onChange, since the text is as it was.
    expect(ta.value).toBe("abc");
    expect(onLimit).toHaveBeenCalledTimes(1);
    expect(changes).toEqual(["abc"]);
    // Undo still takes back the typing before it.
    view.undo();
    expect(ta.value).toBe("ab");
  });

  it("shows a read-only document without letting it change", () => {
    const onRejectedEdit = vi.fn();
    const { ta, view, host } = mount({
      text: "Read me", mode: "read-only", onRejectedEdit,
    });
    expect(ta.readOnly).toBe(true);
    expect(host.dataset["mode"]).toBe("read-only");
    keydown(ta, "a");
    keydown(ta, "Enter");
    keydown(ta, "Backspace");
    expect(onRejectedEdit).toHaveBeenCalledTimes(3);
    // Command keys and arrows aren't edits.
    keydown(ta, "c", { metaKey: true });
    keydown(ta, "ArrowDown");
    keydown(ta, "a", { repeat: true });
    expect(onRejectedEdit).toHaveBeenCalledTimes(3);
    expect(() => view.clear()).toThrow(/read-only/);
    return Promise.all([
      expect(view.cut()).rejects.toThrow(/read-only/),
      expect(view.paste()).rejects.toThrow(/read-only/),
    ]);
  });

  it("switches mode and font", () => {
    const { ta, view, host } = mount({ text: "x" });
    view.setMode("read-only");
    expect(ta.readOnly).toBe(true);
    view.setMode("editable");
    expect(ta.readOnly).toBe(false);
    view.setFont("charcoal-12");
    expect(host.dataset["font"]).toBe("charcoal-12");
    expect(view.font).toBe("charcoal-12");
  });

  it("clears the selection as one undoable edit", () => {
    const onChange = vi.fn();
    const { ta, view } = mount({ text: "one two", onChange });
    ta.setSelectionRange(3, 7);
    expect(view.hasSelection).toBe(true);
    view.clear();
    expect(ta.value).toBe("one");
    expect(onChange).toHaveBeenCalled();
    view.undo();
    expect(ta.value).toBe("one two");
  });

  it("rejects a copy or cut the browser refuses, keeping the text", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: {
      writeText: () => Promise.reject(new DOMException("no", "NotAllowedError")),
    } });
    const { ta, view } = mount({ text: "keep me" });
    ta.setSelectionRange(0, 4);
    await expect(view.copy()).rejects.toThrow(/write to the clipboard/);
    await expect(view.cut()).rejects.toThrow(/write to the clipboard/);
    expect(ta.value).toBe("keep me");
  });

  it("cuts through the Clipboard API when the browser has no command", async () => {
    const written: string[] = [];
    vi.stubGlobal("navigator", { ...navigator, clipboard: {
      writeText: (t: string) => { written.push(t); return Promise.resolve(); },
    } });
    const { ta, view } = mount({ text: "cut this" });
    ta.setSelectionRange(3, 8);
    await view.cut();
    expect(written).toEqual([" this"]);
    expect(ta.value).toBe("cut");
    view.undo();
    expect(ta.value).toBe("cut this");
  });

  it("pastes what the clipboard gives, or says it couldn't", async () => {
    const onLimit = vi.fn();
    let text: Promise<string> = Promise.resolve("pasted");
    vi.stubGlobal("navigator", { ...navigator, clipboard: {
      readText: () => text,
    } });
    const { ta, view } = mount({ text: "[]", maxLength: 10, onLimit });
    ta.setSelectionRange(1, 1);
    await view.paste();
    expect(ta.value).toBe("[pasted]");
    text = Promise.resolve("far too long");
    await view.paste();
    expect(onLimit).toHaveBeenCalledTimes(1);
    expect(ta.value).toBe("[pasted]");
    text = Promise.reject(new DOMException("no", "NotAllowedError"));
    await expect(view.paste()).rejects.toThrow(/read the clipboard/);
    vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
    await expect(view.paste()).rejects.toThrow(/doesn't let the page/);
    expect(ta.value).toBe("[pasted]");
  });

  it("selects all", () => {
    const { ta, view } = mount({ text: "all of it" });
    view.selectAll();
    expect([ta.selectionStart, ta.selectionEnd]).toEqual([0, 9]);
  });
});

describe("trimTrailingSpace", () => {
  it("drops the spaces after a double-clicked word", () => {
    expect(trimTrailingSpace("The quick brown", 4, 10)).toBe(9);
    expect(trimTrailingSpace("a\t\tb", 0, 3)).toBe(1);
    expect(trimTrailingSpace("quick", 0, 5)).toBe(5);
    // A selection of spaces alone stays.
    expect(trimTrailingSpace("a   b", 1, 4)).toBe(4);
  });
});

describe("TextEdit highlight outline", () => {
  const W = 548;
  it("frames a selection within one line as a rectangle", () => {
    const bands = highlightBands({ x: 27, line: 0 }, { x: 60, line: 0 },
                                 false, W, 16);
    expect(bands).toEqual([{ top: 0, bottom: 16, x0: 27, x1: 60 }]);
    expect(outlineRects(bands)).toEqual([
      { x: 27, y: 0, w: 33, h: 1 }, { x: 27, y: 15, w: 33, h: 1 },
      { x: 27, y: 0, w: 1, h: 16 }, { x: 59, y: 0, w: 1, h: 16 },
    ]);
  });

  it("runs to the right edge when the selection goes on", () => {
    const bands = highlightBands({ x: 27, line: 0 }, { x: 80, line: 2 },
                                 false, W, 16);
    expect(bands).toEqual([
      { top: 0, bottom: 16, x0: 27, x1: W },
      { top: 16, bottom: 32, x0: 0, x1: W },
      { top: 32, bottom: 48, x0: 0, x1: 80 },
    ]);
    const rects = outlineRects(bands);
    // Between the first and second bands only the part left of the
    // start is an edge; between the second and last, right of the end.
    expect(rects).toContainEqual({ x: 0, y: 16, w: 27, h: 1 });
    expect(rects).toContainEqual({ x: 80, y: 31, w: W - 80, h: 1 });
    expect(rects).not.toContainEqual(expect.objectContaining({ y: 15 }));
  });

  it("keeps two lines that don't overlap as two frames", () => {
    const bands = highlightBands({ x: 300, line: 0 }, { x: 100, line: 1 },
                                 false, W, 16);
    const rows = outlineRects(bands).filter((r) => r.h === 1);
    expect(rows).toContainEqual({ x: 300, y: 15, w: W - 300, h: 1 });
    expect(rows).toContainEqual({ x: 0, y: 16, w: 100, h: 1 });
  });

  it("drops an empty last band", () => {
    expect(highlightBands({ x: 10, line: 0 }, { x: 0, line: 1 }, false,
                          W, 16)).toHaveLength(1);
  });

  it("mirrors the bands for right-to-left text", () => {
    expect(highlightBands({ x: 521, line: 0 }, { x: 488, line: 0 },
                          false, W, 16, true))
      .toEqual([{ top: 0, bottom: 16, x0: 488, x1: 521 }]);
    expect(highlightBands({ x: 500, line: 0 }, { x: 100, line: 2 },
                          false, W, 16, true))
      .toEqual([
        { top: 0, bottom: 16, x0: 0, x1: 500 },
        { top: 16, bottom: 32, x0: 0, x1: W },
        { top: 32, bottom: 48, x0: 100, x1: W },
      ]);
    // Reaching the line's end runs to the left edge in RTL.
    expect(highlightBands({ x: 500, line: 0 }, { x: 100, line: 0 },
                          true, W, 16, true))
      .toEqual([{ top: 0, bottom: 16, x0: 0, x1: 500 }]);
  });

  it("frames separate visual ranges on one line", () => {
    const bands = [
      { top: 0, bottom: 16, x0: 10, x1: 30 },
      { top: 0, bottom: 16, x0: 50, x1: 80 },
    ];
    const rects = outlineRects(bands);
    expect(rects).toContainEqual({ x: 10, y: 0, w: 20, h: 1 });
    expect(rects).toContainEqual({ x: 50, y: 0, w: 30, h: 1 });
    expect(rects).toContainEqual({ x: 29, y: 0, w: 1, h: 16 });
    expect(rects).toContainEqual({ x: 50, y: 0, w: 1, h: 16 });
    expect(rects).not.toContainEqual({ x: 30, y: 0, w: 20, h: 1 });
  });
});

/** Lay the mirror out the way Chromium does, which happy-dom doesn't:
 * 7px characters on 16px lines, no wrapping, the mirror's box at
 * (20, 100). As in Chromium, a collapsed range on an empty line has no
 * client rect, and a range's bounding rect without one is all zeros.
 * The view's viewport is 64px (four lines) tall and 300px wide, and
 * scrollTop clamps at 0 as a browser's does. */
function fakeLayout(host: HTMLElement, ta: HTMLTextAreaElement): void {
  const BOX = { left: 20, top: 100 };
  const LH = 16, CH = 7;
  const mirror = host.querySelector(".osm-textview-mirror")!;
  const layer = host.querySelector(".osm-textview-highlight")!;
  vi.spyOn(mirror, "getBoundingClientRect").mockReturnValue(
    { left: BOX.left, top: BOX.top, right: BOX.left + 300,
      bottom: BOX.top + 64, width: 300, height: 64 } as DOMRect);
  vi.spyOn(Range.prototype, "getClientRects").mockImplementation(
    function (this: Range) {
      const text = (this.startContainer as Text).data;
      const i = this.startOffset;
      const col = i - (text.lastIndexOf("\n", i - 1) + 1);
      const line = text.slice(0, i).split("\n").length - 1;
      if (this.collapsed && text[i] === "\n" && col === 0)
        return [] as unknown as DOMRectList;
      const left = BOX.left + 1 + col * CH;
      const width = this.collapsed ? 0 : CH;
      const top = BOX.top + line * LH;
      return [{ left, right: left + width, top, bottom: top + LH, width,
                height: LH }] as unknown as DOMRectList;
    });
  vi.spyOn(Range.prototype, "getBoundingClientRect").mockReturnValue(
    { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 } as DOMRect);
  Object.defineProperty(layer, "clientWidth", { value: 300 });
  Object.defineProperty(ta, "clientHeight", { value: 64 });
  let scrollTop = 0;
  Object.defineProperty(ta, "scrollTop", {
    get: () => scrollTop,
    set: (v: number) => { scrollTop = Math.max(0, v); },
  });
}

describe("measuring empty lines", () => {
  beforeEach(() => { document.body.textContent = ""; });
  afterEach(() => vi.restoreAllMocks());

  /** The highlight's rows as [top, height], after `update()`. */
  const rows = (host: HTMLElement) =>
    Array.from(host.querySelectorAll<HTMLElement>(
      ".osm-textview-highlight > div"))
      .map((d) => [parseInt(d.style.top), parseInt(d.style.height)]);

  it("highlights a selection that starts on a blank line", () => {
    // The demo's Read Me: its title, a blank line, then "This is ...".
    const { host, ta, view } = mount({ text: "Title\n\nThis is the text" });
    fakeLayout(host, ta);
    ta.setSelectionRange(6, 14);
    view.update();
    expect(rows(host)).toEqual([[16, 16], [32, 16]]);
  });

  it("highlights blank lines at the end of the text", () => {
    const { host, ta, view } = mount({ text: "ab\n\n\n" });
    fakeLayout(host, ta);
    ta.setSelectionRange(3, 4);
    view.update();
    expect(rows(host)).toEqual([[16, 16]]);
    // All of it: "ab" and the two blank lines, each to the right edge.
    ta.setSelectionRange(0, 5);
    view.update();
    expect(rows(host)).toEqual([[0, 16], [16, 16], [32, 16]]);
  });

  it("keeps the caret in view when undoing an edit on a blank line", () => {
    const lines = Array.from({ length: 100 },
                             (_, i) => (i === 80 ? "" : `line ${i}`));
    const { host, ta, view } = mount({ text: lines.join("\n") });
    fakeLayout(host, ta);
    const at = lines.slice(0, 80).join("\n").length + 1;
    ta.setSelectionRange(at, at);
    type(ta, "X");
    ta.scrollTop = 0; // the reader scrolled back to the top
    view.undo();
    expect(ta.selectionStart).toBe(at);
    // Line 80's bottom at the viewport's bottom.
    expect(ta.scrollTop).toBe(81 * 16 - 64);
  });

  it("keeps a caret after trailing blank lines in view on undo", () => {
    const text = "one\ntwo\nthree\nfour\nfive\nsix\n\n\n";
    const { host, ta, view } = mount({ text });
    fakeLayout(host, ta);
    ta.setSelectionRange(text.length, text.length);
    type(ta, "X");
    ta.scrollTop = 0;
    view.undo();
    // The caret sits on line 8, after the last newline.
    expect(ta.scrollTop).toBe(9 * 16 - 64);
  });
});

describe("bidi highlight geometry", () => {
  beforeEach(() => { document.body.textContent = ""; });
  afterEach(() => vi.restoreAllMocks());

  /** Lay out `chars` (x spans in a 275px rectangle) in the mirror and
   * mock Range geometry for happy-dom. */
  function layout(text: string, dir: "ltr" | "rtl",
                  chars: readonly { x0: number; x1: number; line?: number }[]) {
    const { host, ta, view } = mount({ text });
    ta.style.direction = dir;
    const mirror = host.querySelector(".osm-textview-mirror")!;
    const layer = host.querySelector(".osm-textview-highlight")!;
    const BOX = { left: 20, top: 100 };
    const LH = 16;
    vi.spyOn(mirror, "getBoundingClientRect").mockReturnValue(
      { left: BOX.left, top: BOX.top, right: BOX.left + 275,
        bottom: BOX.top + 80, width: 275, height: 80 } as DOMRect);
    vi.spyOn(Range.prototype, "getClientRects").mockImplementation(
      function (this: Range) {
        if (this.collapsed) {
          const c = chars[this.startOffset];
          if (!c) return [] as unknown as DOMRectList;
          const line = c.line ?? 0;
          return [new DOMRect(BOX.left + c.x0, BOX.top + line * LH,
                              0, LH)] as unknown as DOMRectList;
        }
        const rects: DOMRect[] = [];
        for (let i = this.startOffset;
             i < this.endOffset && i < chars.length; i++) {
          const c = chars[i]!;
          const line = c.line ?? 0;
          rects.push(new DOMRect(BOX.left + c.x0, BOX.top + line * LH,
                                 c.x1 - c.x0, LH));
        }
        return rects as unknown as DOMRectList;
      });
    vi.spyOn(Range.prototype, "getBoundingClientRect").mockReturnValue(
      { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 } as DOMRect);
    Object.defineProperty(layer, "clientWidth", { value: 275 });
    Object.defineProperty(ta, "clientHeight", { value: 80 });
    const rects = () => Array.from(
      host.querySelectorAll<HTMLElement>(".osm-textview-highlight > div"))
      .map((d) => ({
        x: parseFloat(d.style.left), y: parseFloat(d.style.top),
        w: parseFloat(d.style.width), h: parseFloat(d.style.height),
      }));
    return { host, ta, view, rects };
  }

  // Positions measured in a 275px mirror for "ABC שלום" in an RTL field.
  const RTL_CHARS = [
    { x0: 250, x1: 259 }, { x0: 259, x1: 267 }, { x0: 267, x1: 275 },
    { x0: 246, x1: 250 }, { x0: 237, x1: 246 }, { x0: 231, x1: 237 },
    { x0: 227, x1: 231 }, { x0: 219, x1: 227 },
  ];

  it("selects a Latin run in an RTL field, and separate ranges", () => {
    const { ta, view, rects } = layout("ABC שלום", "rtl", RTL_CHARS);
    ta.setSelectionRange(0, 3); // ABC, a left-to-right run
    view.update();
    expect(rects()).toEqual([{ x: 250, y: 0, w: 25, h: 16 }]);
    ta.setSelectionRange(0, 8); // all: full line
    view.update();
    expect(rects()).toEqual([{ x: 0, y: 0, w: 275, h: 16 }]);
    // B through the end skips the unselected A visually between spans.
    ta.setSelectionRange(1, 8);
    view.update();
    expect(rects()).toEqual([
      { x: 0, y: 0, w: 250, h: 16 },
      { x: 259, y: 0, w: 16, h: 16 },
    ]);
  });

  // Positions measured for "abc שלום def" in an LTR field.
  const LTR_CHARS = [
    { x0: 1, x1: 8 }, { x0: 8, x1: 15 }, { x0: 15, x1: 22 },
    { x0: 22, x1: 26 }, { x0: 45, x1: 53 }, { x0: 38, x1: 45 },
    { x0: 34, x1: 38 }, { x0: 26, x1: 34 }, { x0: 53, x1: 57 },
    { x0: 57, x1: 64 }, { x0: 64, x1: 71 }, { x0: 71, x1: 77 },
  ];

  it("selects a Hebrew run in an LTR field, and partial runs", () => {
    const { ta, view, rects } = layout("abc שלום def", "ltr", LTR_CHARS);
    ta.setSelectionRange(4, 8); // the whole Hebrew run
    view.update();
    expect(rects()).toEqual([{ x: 26, y: 0, w: 27, h: 16 }]);
    // Through the first Hebrew letter only: ABC + space, then ש.
    ta.setSelectionRange(0, 5);
    view.update();
    expect(rects()).toEqual([
      { x: 1, y: 0, w: 25, h: 16 },
      { x: 45, y: 0, w: 8, h: 16 },
    ]);
  });

  it("lights only the trailing margin for a selected newline", () => {
    const chars = [
      { x0: 1, x1: 8 }, { x0: 8, x1: 15 }, { x0: 15, x1: 22 },
      { x0: 22, x1: 26 }, { x0: 45, x1: 53 }, { x0: 38, x1: 45 },
      { x0: 34, x1: 38 }, { x0: 26, x1: 34 },
      { x0: 53, x1: 53 }, // newline, at the line's right text edge
      { x0: 1, x1: 8, line: 1 }, { x0: 8, x1: 15, line: 1 },
      { x0: 15, x1: 22, line: 1 }, { x0: 22, x1: 29, line: 1 },
    ];
    const { ta, view, rects } = layout("abc שלום\nnext", "ltr", chars);
    ta.setSelectionRange(8, 9);
    view.update();
    expect(rects()).toEqual([{ x: 53, y: 0, w: 222, h: 16 }]);
    ta.setSelectionRange(8, 10); // the newline and the next line's n
    view.update();
    expect(rects()).toEqual([
      { x: 53, y: 0, w: 222, h: 16 },
      { x: 0, y: 16, w: 8, h: 16 },
    ]);
  });

  // The RTL version of "שלום ABC" followed by a second line.
  const RTL_LINES = [
    { x0: 266, x1: 275 }, { x0: 260, x1: 266 },
    { x0: 256, x1: 260 }, { x0: 248, x1: 256 },
    { x0: 244, x1: 248 }, { x0: 219, x1: 228 },
    { x0: 228, x1: 236 }, { x0: 236, x1: 244 },
    { x0: 244, x1: 244 }, // newline
    { x0: 250, x1: 259, line: 1 }, { x0: 240, x1: 250, line: 1 },
    { x0: 230, x1: 240, line: 1 }, { x0: 220, x1: 230, line: 1 },
  ];

  it("lights the left margin for a selected newline in RTL", () => {
    const { ta, view, rects } =
      layout("שלום ABC\nעולם", "rtl", RTL_LINES);
    ta.setSelectionRange(8, 9);
    view.update();
    expect(rects()).toEqual([{ x: 0, y: 0, w: 219, h: 16 }]);
  });

  it("keeps a whole band for a truly empty line", () => {
    const chars = [
      { x0: 1, x1: 8 }, { x0: 8, x1: 15 },
      { x0: 15, x1: 15 }, // newline ending line 0
      { x0: 0, x1: 0, line: 1 }, // newline making line 1 empty
      { x0: 1, x1: 8, line: 2 },
    ];
    const { ta, view, rects } = layout("ab\n\nש", "ltr", chars);
    ta.setSelectionRange(2, 3); // the newline ending the text line
    view.update();
    expect(rects()).toEqual([{ x: 15, y: 0, w: 260, h: 16 }]);
    ta.setSelectionRange(3, 4); // the newline on the truly empty line
    view.update();
    expect(rects()).toEqual([{ x: 0, y: 16, w: 275, h: 16 }]);
  });

  it("matches plain LTR bands without bidi characters", () => {
    const text = "abc def";
    const chars = Array.from(text, (_, i) => ({
      x0: 1 + i * 7, x1: 1 + (i + 1) * 7,
    }));
    const { ta, view, rects } = layout(text, "ltr", chars);
    ta.setSelectionRange(1, 5);
    view.update();
    expect(rects()).toEqual([{ x: 8, y: 0, w: 28, h: 16 }]);
  });
});

describe("destroy", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("disconnects its observers and listeners and empties the host", () => {
    // Every observer the view makes, and whether it was let go.
    const made: { kind: string; targets: Node[]; disconnected: boolean }[] = [];
    const fake = (kind: string) => class {
      private readonly rec = { kind, targets: [] as Node[],
                               disconnected: false };
      constructor() { made.push(this.rec); }
      observe(target: Node) { this.rec.targets.push(target); }
      unobserve() {}
      takeRecords() { return []; }
      disconnect() { this.rec.disconnected = true; }
    };
    vi.stubGlobal("MutationObserver", fake("mutation"));
    vi.stubGlobal("ResizeObserver", fake("resize"));
    document.body.textContent = "";
    const win = document.createElement("div");
    const host = document.createElement("div");
    win.append(host);
    document.body.append(win);
    const view = mountTextView(host, { label: "Doc", text: "text" });
    // The window's activation on every ancestor, the text's size and
    // the scroll bar's.
    expect(made.map((o) => o.kind).sort())
      .toEqual(["mutation", "resize", "resize"]);
    expect(made.find((o) => o.kind === "mutation")!.targets)
      .toContain(document.body);
    const focus = vi.spyOn(view.textarea, "focus");

    view.destroy();
    expect(made.every((o) => o.disconnected)).toBe(true);
    expect(host.childElementCount).toBe(0);
    expect(host.className).toBe("");
    expect(host.dataset["mode"]).toBeUndefined();
    // Its press handling on the host is gone too.
    host.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(focus).not.toHaveBeenCalled();
    expect(() => view.setText("more")).toThrow(/destroyed/);
    expect(() => view.update()).toThrow(/destroyed/);
    view.destroy();
  });
});

// A view reused across documents (the demo's editor) keeps working.
it("reuses one view for several documents", () => {
  document.body.textContent = "";
  const host = document.createElement("div");
  document.body.append(host);
  const view: OsmiumTextView = mountTextView(host, { label: "Doc" });
  view.setText("first");
  view.setMode("read-only");
  view.setText("second");
  expect(view.text).toBe("second");
  expect(view.mode).toBe("read-only");
});
