// A document window's text, the way TeachText and SimpleText show it
// with TextEdit: white, wrapped to the window's width, a vertical
// scroll bar and nothing else. Measured from SimpleText 1.4 on Mac OS
// 8.0 in an emulator, in the coordinates of the window's content area
// (inside its black edge):
//
//   text rectangle   4px in from the left, top and bottom-strip edges
//                    and 4px short of the scroll bar; the first glyph's
//                    pen 1px inside it, the first line's top on it
//   lines            the font's line: Geneva 12 on 16px (ascent 12,
//                    descent 3, leading 1)
//   scroll bar       vertical only, its black edges over the content's
//                    top and right edges, stopping above the strip
//   bottom strip     15px along the bottom: a black line over white,
//                    from the left edge to the scroll bar, where a
//                    horizontal scroll bar would be; the window's grow
//                    box sits in the corner beside it
//   inactive         the text stays black, the caret goes, the scroll
//                    bar is blank (white inside its 55 edges) and a
//                    selection is framed in a 1px black outline
//                    (TextEdit's outline highlighting)
//   selection        rows of whole lines, from the text rectangle's left
//                    edge at a line's start and on to its right edge
//                    where the selection goes past a line's end
//
// The text is a native <textarea>, so typing, input methods, spelling
// services, the clipboard shortcuts and assistive technology work as in
// any text field. Beyond it this module adds TextEdit's single-level
// undo, the read-only mode SimpleText gives a ttro document, a length
// limit, TextEdit's highlight where the browser draws none (the
// inactive outline, and the selection while a menu has the keyboard),
// and double-click word selection without the trailing space. See the
// README for what differs from TextEdit.
import { attachScrollbar, part } from "./controls.js";
import { installOsmium } from "./install.js";
import { commandModifier } from "./menubar.js";

/** Whether the reader may change the text. */
export type TextViewMode =
  /** Typing, cutting, pasting and undo. */
  | "editable"
  /** Like SimpleText's read-only (ttro) documents: no caret, and every
   * attempt to type goes to `onRejectedEdit` (SimpleText's stop alert).
   * Unlike SimpleText the text can still be selected and copied, which
   * readers and assistive technology need. */
  | "read-only";

/** A strike the text is drawn in (installOsmium registers them). */
export type TextViewFont =
  /** Geneva 12 on 16px lines, TeachText's and SimpleText's default. */
  | "geneva-12"
  /** Geneva 10 on 13px lines. */
  | "geneva-10"
  /** Geneva 9 on 12px lines. */
  | "geneva-9"
  /** Charcoal 12 on 16px lines. */
  | "charcoal-12";

export interface TextViewOptions {
  /** The text area's accessible name (the document's name, say). */
  readonly label: string;
  readonly text?: string;
  /** Defaults to "editable". */
  readonly mode?: TextViewMode;
  /** Defaults to "geneva-12". */
  readonly font?: TextViewFont;
  /** The longest text, in UTF-16 code units; TextEdit's own limit is
   * 32767. An edit that would pass it is refused and reported to
   * `onLimit`. An input method's composition may pass it while it is
   * composed (as with a native maxlength); if its result does, the
   * whole composition is taken back when it ends. Unlimited when
   * omitted. */
  readonly maxLength?: number;
  /** After every edit that changes the text: typing, undo, cut, paste,
   * clear (not setText), and an input method's composition once, as it
   * ends. An edit taken back (one past `maxLength`) or undone to the
   * same text isn't reported. */
  readonly onChange?: () => void;
  /** An edit was refused because the text would pass `maxLength`. */
  readonly onLimit?: () => void;
  /** Someone typed in a "read-only" view. */
  readonly onRejectedEdit?: () => void;
}

export interface OsmiumTextView {
  readonly element: HTMLElement;
  readonly textarea: HTMLTextAreaElement;
  readonly text: string;
  readonly mode: TextViewMode;
  readonly font: TextViewFont;
  /** Whether undo() has something to undo (or, right after one, redo). */
  readonly canUndo: boolean;
  /** Whether some text is selected. */
  readonly hasSelection: boolean;
  /** Replace the whole text: the caret goes to the start, the view to
   * the top, and undo forgets what came before. */
  setText(text: string): void;
  setMode(mode: TextViewMode): void;
  setFont(font: TextViewFont): void;
  /** TextEdit's single-level undo, as a Mac OS 8 application's Undo
   * command offers it: undo the last edit (a run of typing, a cut, a
   * paste, a clear, a drop), and undo again to redo it. Command-Z (or
   * Control-Z) and the browser's own Undo come here too, and Control-Y
   * redoes where Control is the command key. */
  undo(): void;
  /** Copy the selection to the clipboard and delete it. Rejects, leaving
   * the text as it was, when the browser refuses the clipboard (a
   * script may write to it only while handling the reader's own click
   * or keystroke) or the view is read-only. */
  cut(): Promise<void>;
  /** Copy the selection to the clipboard. Rejects when the browser
   * refuses. */
  copy(): Promise<void>;
  /** Replace the selection with the clipboard's text. Browsers let a
   * script read the clipboard only with the reader's permission (a
   * prompt or a Paste button of the browser's own), so this rejects
   * when that is refused or unsupported, and leaves the text alone. A
   * paste that would pass `maxLength` goes to `onLimit` instead. The
   * browser's own Paste (Command-V) needs no permission. */
  paste(): Promise<void>;
  /** Delete the selection without touching the clipboard. Throws in a
   * read-only view. */
  clear(): void;
  selectAll(): void;
  /** Give the text the keyboard. */
  focus(): void;
  /** Re-read the text's extent and redraw the highlight it draws (after
   * changing `textarea` from script, say). Edits, scrolling, resizing and
   * window activation are followed by themselves. */
  update(): void;
  /** End the view: disconnect what it observes (the class of every
   * ancestor, for window activation; its size; the scroll bar's),
   * remove its listeners and take its parts out of the host. Call it
   * before dropping a view: one merely taken out of the page stays
   * observed from the ancestors it had, and alive and redrawing, as
   * long as they are. The other methods throw afterwards. */
  destroy(): void;
}

/** Line heights of the fonts, osmium.css's (the arrow step and the
 * outline's rows). */
const LINE_H: Readonly<Record<TextViewFont, number>> = {
  "geneva-12": 16, "geneva-10": 13, "geneva-9": 12, "charcoal-12": 16,
};
const MODES: readonly TextViewMode[] = ["editable", "read-only"];

/** Characters that can make a line bidirectional: Hebrew, Arabic and
 * the other right-to-left scripts, plus the bidi controls. */
const RTL_TEXT = new RegExp(
  "[\\u0590-\\u08FF\\u200E\\u200F\\u202A-\\u202E" +
  "\\u2066-\\u2069\\uFB1D-\\uFDFF\\uFE70-\\uFEFF" +
  "\\u{10800}-\\u{10FFF}]", "u");

/** Input types that extend a run of typing, which undoes as one edit.
 * Everything else (a paste, a cut, a drop, a spelling correction)
 * undoes on its own. */
const TYPING = new Set([
  "insertText", "insertLineBreak", "insertParagraph",
  "insertCompositionText", "deleteContentBackward", "deleteContentForward",
  "deleteWordBackward", "deleteWordForward", "deleteSoftLineBackward",
  "deleteSoftLineForward", "deleteHardLineBackward", "deleteHardLineForward",
]);

/** A state the text can go back to. */
interface Snapshot {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

/** An input method's composition in progress. */
interface Composition {
  /** The text and selection when it began. */
  readonly before: Snapshot;
  /** The undo state when it began, before its own group was decided. */
  readonly undo: UndoState;
}

/** What decides undo groups (mountTextView's undo section). */
interface UndoState {
  readonly saved: Snapshot | null;
  readonly undone: boolean;
  readonly typing: boolean;
  readonly typedTo: readonly [number, number] | null;
  readonly lastType: string;
}

/** Where a selection's TextEdit highlight region lies: bands of whole
 * lines, each an x interval, in the text rectangle's pixels. */
export interface Band { top: number; bottom: number; x0: number; x1: number }

/** The TextEdit highlight region of a selection from `start` (x, line)
 * to `end` (x, line) in a text rectangle `width` wide with lines `lh`
 * tall: from the start to the rectangle's right edge, whole lines, then
 * from its left edge to the end. A start at the beginning of a line
 * begins at the left edge; `toEdge` runs the last line to the right
 * edge (the selection goes on past its end). With `rtl`, the same
 * region runs the other way: from the start's right edge to the left
 * edge, whole lines, then to the end's left edge. */
export function highlightBands(start: { x: number; line: number },
                               end: { x: number; line: number },
                               toEdge: boolean, width: number,
                               lh: number, rtl = false): Band[] {
  if (rtl) {
    if (end.line === start.line)
      return [{ top: start.line * lh, bottom: (start.line + 1) * lh,
                x0: toEdge ? 0 : end.x, x1: start.x }]
        .filter((b) => b.x1 > b.x0);
    const bands: Band[] = [
      { top: start.line * lh, bottom: (start.line + 1) * lh,
        x0: 0, x1: start.x },
    ];
    if (end.line > start.line + 1)
      bands.push({ top: (start.line + 1) * lh, bottom: end.line * lh,
                   x0: 0, x1: width });
    bands.push({ top: end.line * lh, bottom: (end.line + 1) * lh,
                 x0: toEdge ? 0 : end.x, x1: width });
    return bands.filter((b) => b.x1 > b.x0);
  }
  const x1 = toEdge ? width : end.x;
  if (end.line === start.line)
    return [{ top: start.line * lh, bottom: (start.line + 1) * lh,
              x0: start.x, x1 }];
  const bands: Band[] = [{ top: start.line * lh, bottom: (start.line + 1) * lh,
                           x0: start.x, x1: width }];
  if (end.line > start.line + 1)
    bands.push({ top: (start.line + 1) * lh, bottom: end.line * lh,
                 x0: 0, x1: width });
  bands.push({ top: end.line * lh, bottom: (end.line + 1) * lh, x0: 0, x1 });
  return bands.filter((b) => b.x1 > b.x0);
}

/** [a0, a1) without the union of `cuts`: zero, one or more intervals. */
function withoutAll(a0: number, a1: number,
                    cuts: readonly (readonly [number, number])[]):
    [number, number][] {
  let spans: [number, number][] = a1 > a0 ? [[a0, a1]] : [];
  for (const [b0, b1] of cuts) {
    const next: [number, number][] = [];
    for (const [c0, c1] of spans) {
      if (b1 <= c0 || b0 >= c1) { next.push([c0, c1]); continue; }
      if (b0 > c0) next.push([c0, b0]);
      if (b1 < c1) next.push([b1, c1]);
    }
    spans = next;
  }
  return spans;
}

/** The 1px frame of the bands' union, drawn inside it as QuickDraw's
 * FrameRgn draws: rectangles {x, y, w, h}. A band's top row is framed
 * where the band above doesn't reach, its bottom row where the band
 * below doesn't, and both its end columns fully. Bands can share a
 * line when a bidi selection has separate visual runs. */
export function outlineRects(bands: readonly Band[]):
    { x: number; y: number; w: number; h: number }[] {
  const out: { x: number; y: number; w: number; h: number }[] = [];
  const byTop = new Map<number, [number, number][]>();
  const byBottom = new Map<number, [number, number][]>();
  for (const b of bands) {
    for (const [map, y] of [[byTop, b.top], [byBottom, b.bottom]] as const) {
      const spans = map.get(y) ?? [];
      spans.push([b.x0, b.x1]);
      map.set(y, spans);
    }
  }
  for (const spans of byTop.values()) spans.sort((p, q) => p[0] - q[0]);
  for (const spans of byBottom.values()) spans.sort((p, q) => p[0] - q[0]);
  for (const b of bands) {
    const above = byBottom.get(b.top) ?? [];
    const below = byTop.get(b.bottom) ?? [];
    const rows: [number, [number, number][]][] = [
      [b.top, withoutAll(b.x0, b.x1, above)],
      [b.bottom - 1, withoutAll(b.x0, b.x1, below)],
    ];
    for (const [y, spans] of rows)
      for (const [x0, x1] of spans) out.push({ x: x0, y, w: x1 - x0, h: 1 });
    out.push({ x: b.x0, y: b.top, w: 1, h: b.bottom - b.top },
             { x: b.x1 - 1, y: b.top, w: 1, h: b.bottom - b.top });
  }
  return out;
}

/** The selection a double-click made, without the spaces after its
 * word (TextEdit's word selection), when there is a word to keep. */
export function trimTrailingSpace(text: string, start: number,
                                  end: number): number {
  let e = end;
  while (e > start && (text[e - 1] === " " || text[e - 1] === "\t")) e--;
  return e > start ? e : end;
}

/** Mount a text view in `host`, which it fills: give it a size (the
 * whole content area of a document window, say, with `inset: 0`). The
 * host should be in the document, so the scroll bar can size itself.
 * Throws on an unknown mode or font. End it with `destroy()`. */
export function mountTextView(host: HTMLElement,
                              opts: TextViewOptions): OsmiumTextView {
  let mode = opts.mode ?? "editable";
  let font = opts.font ?? "geneva-12";
  checkMode(mode);
  checkFont(font);
  const max = opts.maxLength ?? Infinity;

  host.classList.add("osm-textview");
  const textarea = part("textarea", "") as HTMLTextAreaElement;
  textarea.setAttribute("aria-label", opts.label);
  // Mac OS 8 had no spelling checker underlining words as you type.
  textarea.spellcheck = false;
  textarea.value = opts.text ?? "";
  const layer = part("div", "osm-textview-highlight");
  layer.setAttribute("aria-hidden", "true");
  const mirror = part("div", "osm-textview-mirror");
  mirror.setAttribute("aria-hidden", "true");
  const strip = part("div", "osm-textview-strip");
  host.append(mirror, textarea, layer, strip);
  const sb = attachScrollbar(host, textarea, () => LINE_H[font]);
  // Every listener the view adds, removed by destroy().
  const listening = new AbortController();
  const signal = listening.signal;
  let destroyed = false;

  function applyMode(): void {
    textarea.readOnly = mode === "read-only";
    host.dataset["mode"] = mode;
  }
  function applyFont(): void { host.dataset["font"] = font; }
  applyMode();
  applyFont();

  // ---- undo ---------------------------------------------------------------
  // One state to go back to. It is taken before an edit that starts a
  // new group: any edit but typing, or typing after the caret moved (the
  // selection isn't where the last typing left it). Undo swaps it with
  // the current state, so undoing again redoes.
  let saved: Snapshot | null = null;
  let undone = false;
  let typing = false;
  let typedTo: readonly [number, number] | null = null;
  let lastType = "";
  // The state before the current edit, to go back to if it overflows.
  let before: Snapshot | null = null;
  // An input method's composition is one edit however many steps it
  // takes (each replaces the marked text, the selection moving each
  // time): its undo group is decided as it starts, and it is checked
  // against maxLength and reported to onChange as it ends. Its steps
  // are left alone meanwhile, as a native maxlength leaves them:
  // setting the value mid-composition ends it in Chromium without a
  // compositionend, and the input method's commit then arrives as
  // plain typing.
  let composition: Composition | null = null;
  // An edit this module makes itself has taken its snapshot already.
  let scripted = false;
  // The text onChange last saw (or setText set), so only a change of
  // it is reported.
  let reported = textarea.value;

  const current = (): Snapshot => ({
    text: textarea.value, start: textarea.selectionStart,
    end: textarea.selectionEnd,
  });

  function snapshot(): void {
    saved = current();
    undone = false;
  }

  function restore(s: Snapshot): void {
    textarea.value = s.text;
    textarea.setSelectionRange(s.start, s.end);
    reveal(s.end);
  }

  function changed(): void {
    sb.update();
    redraw();
    if (textarea.value === reported) return;
    reported = textarea.value;
    opts.onChange?.();
  }

  function undo(): void {
    if (!saved) return;
    const now = current();
    restore(saved);
    saved = now;
    undone = !undone;
    typing = false;
    changed();
  }

  /** Length of the text an edit inserts, as far as beforeinput tells. */
  function inserted(e: InputEvent): number {
    if (e.inputType === "insertLineBreak" || e.inputType === "insertParagraph")
      return 1;
    return (e.data ?? e.dataTransfer?.getData("text/plain") ?? "").length;
  }

  /** Start a new undo group for an edit of `inputType` at the
   * selection, unless it goes on with the run of typing before it. */
  function group(inputType: string): void {
    const { selectionStart: s, selectionEnd: t } = textarea;
    const isTyping = TYPING.has(inputType);
    const moved = !typedTo || typedTo[0] !== s || typedTo[1] !== t;
    const sameDrag = inputType === "insertFromDrop" &&
      lastType === "deleteByDrag";
    if (!sameDrag && (!isTyping || !typing || moved)) snapshot();
    typing = isTyping;
    lastType = inputType;
  }

  textarea.addEventListener("compositionstart", () => {
    const undoState: UndoState = { saved, undone, typing, typedTo, lastType };
    composition = { before: current(), undo: undoState };
    // Where an input after compositionend (the commit, in an engine that
    // sends it last) that overflows goes back to.
    before = composition.before;
    group("insertCompositionText");
  }, { signal });

  // A composition that passed maxLength goes back whole: the text, the
  // selection and undo return to what they were before it began.
  textarea.addEventListener("compositionend", () => {
    const c = composition;
    composition = null;
    if (!c) return;
    if (textarea.value.length > max) {
      restore(c.before);
      ({ saved, undone, typing, typedTo, lastType } = c.undo);
      opts.onLimit?.();
    } else {
      typedTo = [textarea.selectionStart, textarea.selectionEnd];
    }
    changed();
  }, { signal });

  textarea.addEventListener("beforeinput", (e) => {
    if (e.inputType === "historyUndo" || e.inputType === "historyRedo") {
      e.preventDefault();
      // WebKit sends these to a read-only text area too.
      if (mode === "editable" && (e.inputType === "historyUndo") !== undone)
        undo();
      return;
    }
    // A composition's steps belong to the group it started.
    if (composition) return;
    const { selectionStart: s, selectionEnd: t, value } = textarea;
    if (value.length - (t - s) + inserted(e) > max &&
        e.inputType.startsWith("insert") && e.cancelable) {
      e.preventDefault();
      opts.onLimit?.();
      return;
    }
    before = current();
    if (!scripted) group(e.inputType);
  }, { signal });

  textarea.addEventListener("input", () => {
    if (composition) {
      // Drawn as it goes; checked and reported as it ends.
      sb.update();
      redraw();
      return;
    }
    // An edit whose beforeinput couldn't be cancelled.
    if (textarea.value.length > max && before) {
      restore(before);
      opts.onLimit?.();
    }
    typedTo = [textarea.selectionStart, textarea.selectionEnd];
    changed();
  }, { signal });

  textarea.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const command = (e.metaKey || e.ctrlKey) && !e.altKey;
    const k = e.key.toLowerCase();
    if (command && k === "z") {
      // Command-Z undoes and redoes by turns; Shift-Command-Z only redoes.
      e.preventDefault();
      if (mode === "editable" && (!e.shiftKey || undone)) undo();
      return;
    }
    // Control-Y redoes where Control is the command key (Windows and
    // Linux) and there is something to redo. Command-Y is Safari's
    // History, and Control-Y a Mac text field's yank: the browser's.
    if (k === "y" && e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      if (commandModifier(navigator.platform) !== "control") return;
      if (mode !== "editable" || !undone) return;
      e.preventDefault();
      undo();
      return;
    }
    if (mode !== "read-only" || e.repeat || command) return;
    if (e.key.length === 1 || ["Enter", "Backspace", "Delete"].includes(e.key))
      opts.onRejectedEdit?.();
  }, { signal });

  // Double-click selects a word; browsers that take the space after it
  // too (Chromium on Windows) give it back, as TextEdit does.
  textarea.addEventListener("dblclick", () => {
    const { selectionStart: s, selectionEnd: t, value } = textarea;
    const e = trimTrailingSpace(value, s, t);
    if (e !== t) textarea.setSelectionRange(s, e, "forward");
  }, { signal });

  // Presses in the margins around the text rectangle and on the strip
  // go to the text, as a press anywhere in TextEdit's view rectangle
  // would.
  host.addEventListener("pointerdown", (e) => {
    if (e.target !== host && e.target !== strip) return;
    e.preventDefault();
    textarea.focus({ preventScroll: true });
  }, { signal });

  // ---- edits made from menus ------------------------------------------------

  function requireEditable(what: string): void {
    if (mode === "read-only")
      throw new Error(`can't ${what} in a read-only text view`);
  }

  /** Replace the selection with `text` as one undoable edit, through the
   * browser's editing commands where it has them (which keep the caret
   * in view and fire input events), else setRangeText. */
  function replaceSelection(text: string): void {
    textarea.focus({ preventScroll: true });
    snapshot();
    // No beforeinput comes for a scripted edit to take this.
    before = current();
    typing = false;
    scripted = true;
    try {
      const done = text ? command("insertText", text) : command("delete");
      if (!done) {
        textarea.setRangeText(text, textarea.selectionStart,
                              textarea.selectionEnd, "end");
        textarea.dispatchEvent(new Event("input"));
        reveal(textarea.selectionEnd);
      }
    } finally {
      scripted = false;
    }
  }

  function selected(): string {
    return textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
  }

  /** Copy `text` (the selection) with the browser's `name` command, or
   * else the Clipboard API. Resolves to whether the browser's command
   * did it, which for "cut" also deleted the selection. */
  async function writeClipboard(text: string,
                                name: "copy" | "cut"): Promise<boolean> {
    textarea.focus({ preventScroll: true });
    // The browser's own command works inside the reader's click or
    // keystroke in every engine and needs no permission.
    if (command(name)) return true;
    if (!navigator.clipboard?.writeText)
      throw new Error("This browser doesn't let the page use the clipboard.");
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      throw new Error("The browser didn't let the page write to the " +
                      "clipboard.", { cause: err });
    }
    return false;
  }

  async function cut(): Promise<void> {
    requireEditable("cut");
    const text = selected();
    if (!text) return;
    // Browsers fire no beforeinput for their own commands run from
    // script, so the cut's undo state is taken here, and put back if
    // the cut doesn't happen.
    const kept = { saved, undone };
    snapshot();
    typing = false;
    let native: boolean;
    try {
      native = await writeClipboard(text, "cut");
    } catch (err) {
      ({ saved, undone } = kept);
      throw err;
    }
    // The browser's cut removed the text itself.
    if (!native) replaceSelection("");
  }

  async function copy(): Promise<void> {
    const text = selected();
    if (text) await writeClipboard(text, "copy");
  }

  async function paste(): Promise<void> {
    requireEditable("paste");
    if (!navigator.clipboard?.readText)
      throw new Error("This browser doesn't let the page read the clipboard.");
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch (err) {
      throw new Error("The browser didn't let the page read the clipboard.",
                      { cause: err });
    }
    const { selectionStart: s, selectionEnd: t, value } = textarea;
    if (value.length - (t - s) + text.length > max) {
      opts.onLimit?.();
      return;
    }
    replaceSelection(text);
  }

  // ---- the highlight the browser doesn't draw ------------------------------
  // The browser draws no selection in a text area without the keyboard,
  // so this draws TextEdit's from a copy of the text laid out the same
  // way (the mirror): the selection's highlight region framed while the
  // window is inactive (TEDeactivate's outline), and filled while the
  // window is active but the keyboard is elsewhere, in one of its menus,
  // say. The fill is blended over the text, so the text under it takes
  // the highlight's text color as the browser's own selection would:
  // multiplied by the Highlight Color (black text stays black), or
  // inverted for Black & White.

  function lineHeight(): number { return LINE_H[font]; }

  /** Where the character at `i` (its left edge, or with `after` its
   * right edge) lies in the mirror, relative to the text rectangle. A
   * newline, which may have no box of its own, is measured by the
   * position just before it. */
  function measure(node: Text, i: number,
                   after: boolean): { x: number; line: number } {
    const data = node.data;
    const newline = data[i] === "\n";
    if (newline && (i === 0 || data[i - 1] === "\n")) {
      // A newline alone on its line (a blank line, or one of several at
      // the end): Chromium gives the position before it no client rect,
      // and the all-zero bounding rect would put it above the text. It
      // starts its line, counted from the first newline of its run:
      // that one ends a line of text (so it has a rect), or is the
      // text's first character, alone on line 0. Each newline after it
      // is alone on the next line.
      let first = i;
      while (first > 0 && data[first - 1] === "\n") first--;
      const line = first === 0 ? 0 : measure(node, first, false).line;
      return { x: 0, line: line + i - first };
    }
    const range = document.createRange();
    range.setStart(node, i);
    range.setEnd(node, newline ? i : i + 1);
    const r = range.getClientRects()[0] ?? range.getBoundingClientRect();
    const box = mirror.getBoundingClientRect();
    const x = Math.round((after && !newline ? r.right : r.left) - box.left);
    return { x, line: Math.floor((r.top - box.top + 1) / lineHeight()) };
  }

  /** A selected visual span on one line, in text-rectangle pixels. */
  interface VisualSpan { x0: number; x1: number; line: number }

  /** The visual rectangles a mirror range covers, in mid positions. */
  function rangeSpans(node: Text, a: number, b: number,
                      box: DOMRect, lh: number): VisualSpan[] {
    const range = document.createRange();
    range.setStart(node, a);
    range.setEnd(node, b);
    const out: VisualSpan[] = [];
    for (const r of Array.from(range.getClientRects())) {
      if (r.width <= 0) continue;
      out.push({
        x0: Math.round(r.left - box.left),
        x1: Math.round(r.right - box.left),
        line: Math.floor((r.top - box.top + 1) / lh),
      });
    }
    return out;
  }

  /** Merge overlapping or touching x spans, keeping each line's order. */
  function mergeSpans(spans: readonly { x0: number; x1: number }[]):
      { x0: number; x1: number }[] {
    const sorted = [...spans].sort((a, b) => a.x0 - b.x0);
    const out: { x0: number; x1: number }[] = [];
    for (const s of sorted) {
      const last = out[out.length - 1];
      if (last && s.x0 <= last.x1 + 1)
        last.x1 = Math.max(last.x1, s.x1);
      else out.push({ x0: s.x0, x1: s.x1 });
    }
    return out;
  }

  /** The visual line of a character, as the mirror lays it out. */
  function lineAt(node: Text, i: number): number {
    const last = textarea.value.length - 1;
    return measure(node, Math.max(0, Math.min(i, last)), false).line;
  }

  /** First and past-the-end character indices of a visual line. */
  function lineBounds(node: Text, line: number): [number, number] {
    const n = textarea.value.length;
    if (!n) return [0, 0];
    let lo = 0, hi = n - 1, first = n;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lineAt(node, mid) >= line) { first = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    if (first === n) return [n, n];
    lo = first;
    hi = n - 1;
    let end = n;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lineAt(node, mid) > line) { end = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    return [first, end];
  }

  /** The visual extent of all the glyphs on a line, or null when blank. */
  function lineExtent(node: Text, line: number, box: DOMRect,
                      lh: number): { x0: number; x1: number } | null {
    const [a, b] = lineBounds(node, line);
    if (b <= a) return null;
    const spans = rangeSpans(node, a, b, box, lh)
      .filter((s) => s.line === line);
    if (!spans.length) return null;
    let x0 = Infinity, x1 = -Infinity;
    for (const s of spans) {
      if (s.x0 < x0) x0 = s.x0;
      if (s.x1 > x1) x1 = s.x1;
    }
    return { x0, x1 };
  }

  /** Extend the selected span that reaches the line's text edge out to
   * the rectangle's edge, as TextEdit does for a selection that runs
   * on past the end of a line. */
  function extendSpan(spans: { x0: number; x1: number }[],
                      extent: { x0: number; x1: number },
                      side: "left" | "right", width: number): void {
    if (!spans.length) return;
    let first = spans[0]!, last = spans[0]!;
    for (const sp of spans) {
      if (sp.x0 < first.x0) first = sp;
      if (sp.x1 > last.x1) last = sp;
    }
    if (side === "left") {
      if (Math.abs(first.x0 - extent.x0) <= 1) first.x0 = 0;
    } else if (Math.abs(last.x1 - extent.x1) <= 1) {
      last.x1 = width;
    }
  }

  /** Bands for a selection that may contain bidi runs: follow the
   * mirror's visual rectangles instead of assuming one direction, and
   * allow separate visual ranges on a line when the selected logical
   * run skips an unselected glyph visually between them. */
  function bidiBands(node: Text, s: number, t: number, toEdge: boolean,
                    width: number, lh: number,
                    baseRtl: boolean): Band[] {
    const box = mirror.getBoundingClientRect();
    const spans = rangeSpans(node, s, t, box, lh);
    const byLine = new Map<number, VisualSpan[]>();
    for (const sp of spans) {
      const list = byLine.get(sp.line) ?? [];
      list.push(sp);
      byLine.set(sp.line, list);
    }
    const startLine = measure(node, s, false).line;
    const endLine = measure(node, t - 1, true).line;
    const pen = parseFloat(getComputedStyle(textarea).paddingLeft) || 0;
    const bands: Band[] = [];
    const full = (line: number) => {
      bands.push({ top: line * lh, bottom: (line + 1) * lh, x0: 0, x1: width });
    };
    for (let line = startLine; line <= endLine; line++) {
      const first = line === startLine, last = line === endLine;
      const spansHere = byLine.get(line) ?? [];
      const intervals = mergeSpans(spansHere);
      if (!first && !last) { full(line); continue; }
      if (!intervals.length) {
        const ext = lineExtent(node, line, box, lh);
        if (!ext) { full(line); continue; }
        // Only a zero-width selection (its newline) is on this line:
        // light the trailing margin from the text's edge to the line's
        // edge, not the unselected text.
        if (baseRtl) {
          if (ext.x0 > 0)
            bands.push({ top: line * lh, bottom: (line + 1) * lh,
                         x0: 0, x1: ext.x0 });
        } else if (ext.x1 < width) {
          bands.push({ top: line * lh, bottom: (line + 1) * lh,
                       x0: ext.x1, x1: width });
        }
        continue;
      }
      const [lineStart, lineEnd] = lineBounds(node, line);
      if (lineStart < lineEnd && s <= lineStart && lineEnd <= t) {
        full(line);
        continue;
      }
      const extent = lineExtent(node, line, box, lh);
      if (first && !baseRtl) {
        const startX = measure(node, s, false).x;
        if (startX <= pen) {
          const it = intervals.find((sp) =>
            startX >= sp.x0 - 1 && startX <= sp.x1 + 1);
          if (it) it.x0 = 0;
        }
      }
      if (extent) {
        const trailing = baseRtl ? "left" : "right";
        const leading = baseRtl ? "right" : "left";
        if (!last) extendSpan(intervals, extent, trailing, width);
        else if (first) {
          if (toEdge) extendSpan(intervals, extent, trailing, width);
        } else {
          extendSpan(intervals, extent, leading, width);
          if (toEdge) extendSpan(intervals, extent, trailing, width);
        }
      }
      for (const sp of intervals) {
        if (sp.x1 > sp.x0)
          bands.push({ top: line * lh, bottom: (line + 1) * lh,
                       x0: sp.x0, x1: sp.x1 });
      }
    }
    return bands;
  }

  function syncMirror(): Text {
    const text = textarea.value;
    let node = mirror.firstChild as Text | null;
    if (!node) mirror.append(node = document.createTextNode(""));
    if (node.data !== text) node.data = text;
    return node;
  }

  function redraw(): void {
    layer.textContent = "";
    const { selectionStart: s, selectionEnd: t } = textarea;
    const inactive = host.closest(".osm-inactive") !== null;
    if (s >= t || (document.activeElement === textarea && !inactive)) return;
    const node = syncMirror();
    const lh = lineHeight();
    const width = layer.clientWidth;
    const style = getComputedStyle(textarea);
    const rtl = style.direction === "rtl";
    const text = textarea.value;
    const toEdge = text[t - 1] === "\n" || t === text.length;
    let bands: Band[];
    if (rtl || RTL_TEXT.test(text)) {
      bands = bidiBands(node, s, t, toEdge, width, lh, rtl);
    } else {
      // Plain left-to-right text keeps the measured TextEdit bands.
      const start = measure(node, s, false);
      // The text's first pixel column, 1px inside the text rectangle: a
      // selection starting there starts at the rectangle's edge.
      const pen = parseFloat(style.paddingLeft) || 0;
      if (start.x <= pen) start.x = 0;
      const end = measure(node, t - 1, true);
      bands = highlightBands(start, end, toEdge, width, lh, false);
    }
    const dy = -textarea.scrollTop;
    const rects = inactive ? outlineRects(bands)
      : bands.map((b) => ({ x: b.x0, y: b.top, w: b.x1 - b.x0,
                            h: b.bottom - b.top }));
    const cls = inactive ? "" : invertsText() ? "osm-textview-invert"
                                              : "osm-textview-fill";
    for (const r of rects) {
      const d = part("div", cls);
      d.style.cssText = `left:${r.x}px;top:${r.y + dy}px;` +
        `width:${r.w}px;height:${r.h}px`;
      layer.append(d);
    }
  }

  /** Whether the Highlight Color inverts (Black & White: white text). */
  function invertsText(): boolean {
    const c = getComputedStyle(host).getPropertyValue("--osm-highlight-text");
    return ["#fff", "#ffffff", "white"].includes(c.trim().toLowerCase());
  }

  /** Scroll the text so position `i` is in view. */
  function reveal(i: number): void {
    const node = syncMirror();
    const lh = lineHeight();
    const at = node.data.length
      ? measure(node, Math.min(i, node.data.length - 1), i >= node.data.length)
      : { x: 0, line: 0 };
    // A caret after a final newline sits on the line below it.
    const line = i >= node.data.length && node.data.endsWith("\n")
      ? at.line + 1 : at.line;
    const top = line * lh;
    if (top < textarea.scrollTop) textarea.scrollTop = top;
    else if (top + lh > textarea.scrollTop + textarea.clientHeight)
      textarea.scrollTop = top + lh - textarea.clientHeight;
  }

  // Activation lives on the window around the view: watch every
  // ancestor's class, again whenever the text gains or loses the
  // keyboard (a window mounted around the view after it).
  const watch = new MutationObserver(redraw);
  function watchAncestors(): void {
    for (let el = host.parentElement; el; el = el.parentElement)
      watch.observe(el, { attributes: true, attributeFilter: ["class"] });
  }
  watchAncestors();
  for (const type of ["focus", "blur"])
    textarea.addEventListener(type, () => { watchAncestors(); redraw(); },
                              { signal });
  textarea.addEventListener("scroll", redraw, { passive: true, signal });
  textarea.addEventListener("select", redraw, { signal });
  const resize = new ResizeObserver(redraw);
  resize.observe(textarea);
  // The fonts change the text's layout once they are in.
  void installOsmium().catch(() => {}).finally(() => {
    if (destroyed) return;
    sb.update();
    redraw();
  });

  function alive(): void {
    if (destroyed) throw new Error("this text view was destroyed");
  }

  return {
    element: host,
    textarea,
    get text() { return textarea.value; },
    get mode() { return mode; },
    get font() { return font; },
    get canUndo() { return saved !== null; },
    get hasSelection() {
      return textarea.selectionStart < textarea.selectionEnd;
    },
    setText(text) {
      alive();
      textarea.value = text;
      reported = textarea.value;
      composition = null;
      textarea.setSelectionRange(0, 0);
      textarea.scrollTop = 0;
      saved = null;
      before = null;
      undone = false;
      typing = false;
      typedTo = null;
      sb.update();
      redraw();
    },
    setMode(next) {
      alive();
      checkMode(next);
      mode = next;
      applyMode();
    },
    setFont(next) {
      alive();
      checkFont(next);
      font = next;
      applyFont();
      sb.update();
      redraw();
    },
    undo() {
      alive();
      if (mode === "editable") undo();
    },
    async cut() {
      alive();
      return cut();
    },
    async copy() {
      alive();
      return copy();
    },
    async paste() {
      alive();
      return paste();
    },
    clear() {
      alive();
      requireEditable("clear");
      if (textarea.selectionStart < textarea.selectionEnd) replaceSelection("");
    },
    selectAll() {
      alive();
      textarea.focus({ preventScroll: true });
      textarea.select();
      redraw();
    },
    focus() {
      alive();
      textarea.focus({ preventScroll: true });
    },
    update() {
      alive();
      sb.update();
      redraw();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      listening.abort();
      watch.disconnect();
      resize.disconnect();
      sb.destroy();
      mirror.remove();
      textarea.remove();
      layer.remove();
      strip.remove();
      host.classList.remove("osm-textview");
      delete host.dataset["mode"];
      delete host.dataset["font"];
    },
  };
}

/** A browser editing command on the focused text area; false where it
 * is refused or unsupported (document.execCommand is deprecated but has
 * no replacement for these). */
function command(name: string, value?: string): boolean {
  if (typeof document.execCommand !== "function") return false;
  try {
    return document.execCommand(name, false, value);
  } catch {
    return false;
  }
}

function checkMode(mode: TextViewMode): void {
  if (!MODES.includes(mode))
    throw new RangeError(`text view mode ${JSON.stringify(mode)} must be ` +
                         '"editable" or "read-only"');
}

function checkFont(font: TextViewFont): void {
  // Not Object.hasOwn, which WebKit before Safari 15.4 lacks
  // (older-webkit.test.ts).
  if (!Object.prototype.hasOwnProperty.call(LINE_H, font))
    throw new RangeError(`text view font ${JSON.stringify(font)} must be ` +
                         Object.keys(LINE_H).map((f) => `"${f}"`).join(", "));
}
