// Osmium runtime: registers the Mac OS 8 bitmap fonts and the sprite
// images osmium.css draws with. mountWindow() calls it; pages that
// use Osmium controls without a window call it themselves.
import { followAccent, unfollowAccent } from "./appearance.js";
import { emboldened, strikeGlyphs } from "./bitmapfont.js";
import type { StrikeData } from "./bitmapfont.js";
import { CHARCOAL_12 } from "./fonts/charcoal12.js";
import { GENEVA_9 } from "./fonts/geneva9.js";
import { GENEVA_10 } from "./fonts/geneva10.js";
import { GENEVA_12 } from "./fonts/geneva12.js";
import { runtime } from "./runtime.js";
import { spriteProperties } from "./sprites.js";
import type { Palette } from "./sprites.js";
import { addRootStyle } from "./style.js";
import { buildPixelFont } from "./ttf.js";

/** Add the sprite custom properties and the font faces (Charcoal 12,
 * Geneva 12, Geneva 10 and Geneva 9, each with QuickDraw-synthesized
 * bold).
 * Shared by all copies in the page. A failed attempt is forgotten, so the
 * next call tries the fonts again; callers should report the error and
 * carry on, and text falls back to the next family in osmium.css.
 * Resolves once the fonts can be measured; rejects if the browser
 * refuses a face. */
export function installOsmium(): Promise<void> {
  const state = runtime();
  const set = document.fonts as unknown as {
    add(f: FontFace): void; delete?(f: FontFace): void;
  };
  // If the page (or a test) took the sprite style back out, the old
  // install is no longer in the page: drop its faces and install again.
  if (state.installed && state.spriteStyle && !state.spriteStyle.isConnected) {
    for (const f of state.faces) set.delete?.(f);
    state.faces = [];
    state.installed = null;
  }
  if (state.installed) return state.installed;
  // An async body turns a synchronous throw (say, a malformed strike)
  // into the same rejection a refused face produces. Everything
  // before the await still runs now, so the sprites exist at first paint.
  const attempt = (async () => {
    if (!state.runtimeAdded || (state.spriteStyle && !state.spriteStyle.isConnected)) {
      const props = spriteProperties();
      const css = props.map(([name, url]) => `${name}: ${url};`).join("\n");
      state.spriteStyle = addRootStyle(`:root {\n${css}\n}`, props, { preserveInline: true });
    }
    if (!state.runtimeAdded) {
      trackInputModality();
      state.runtimeAdded = true;
    }
    // Geneva 9 bold is for <strong> in Balloon Help messages. No bold
    // Geneva 9 was captured from Mac OS 8; it is synthesized the way
    // QuickDraw emboldens the other strikes.
    // Geneva 12 is the document font (--osm-font-document, the text
    // view's default).
    const faces = [CHARCOAL_12, GENEVA_12, GENEVA_10, GENEVA_9]
      .flatMap((s) => [face(s, false), face(s, true)]);
    for (const f of faces) set.add(f);
    state.faces = faces;
    try {
      await Promise.all(faces.map((f) => f.load()));
    } catch (err) {
      for (const f of faces) set.delete?.(f);
      if (state.faces === faces) state.faces = [];
      throw err;
    }
  })();
  state.installed = attempt;
  // A refused face leaves no usable fonts; forget the attempt so a
  // later call (after the cause is gone) can try again.
  attempt.catch(() => { if (state.installed === attempt) state.installed = null; });
  return attempt;
}

/** Keep .osm-kbd on the root while the keyboard is driving: set by any
 * unmodified key, cleared by any press. osmium.css draws focus rings
 * only under it. */
function trackInputModality(): void {
  const root = document.documentElement;
  document.addEventListener("keydown", (e) => {
    if (!e.metaKey && !e.ctrlKey) root.classList.add("osm-kbd");
  }, true);
  document.addEventListener("pointerdown", () => {
    root.classList.remove("osm-kbd");
  }, true);
}

/** Whether an app sprite keeps the built-in palette's Lavender accent
 * keys ("fixed") or is redrawn in the accent setAppearance sets
 * ("follow"). */
export type SpriteAccent = "fixed" | "follow";

/** Add an app's own sprites (icons, say) as --osm-sprite-<name>
 * custom properties, drawn with the built-in palette plus `palette`.
 * With `accent: "follow"`, the accent keys (w q p m l j n h) take the
 * current accent now and after every setAppearance; `palette` still
 * wins over them. Registering a name again replaces it, "fixed" or
 * "follow". Works before or after installOsmium(); throws on an unknown
 * palette key or a ragged grid. */
export function registerSprites(
  sprites: Readonly<Record<string, readonly string[]>>,
  palette: Palette = {},
  options: { readonly accent?: SpriteAccent } = {},
): void {
  const accent = options.accent ?? "fixed";
  if (accent !== "fixed" && accent !== "follow")
    throw new RangeError(`sprite accent ${JSON.stringify(accent)} must be ` +
                         '"fixed" or "follow"');
  if (accent === "follow") {
    followAccent(Object.entries(sprites), palette);
    return;
  }
  const props = spriteProperties(Object.entries(sprites), palette);
  const css = props.map(([name, url]) => `${name}: ${url};`).join("\n");
  unfollowAccent(Object.keys(sprites));
  addRootStyle(`:root {\n${css}\n}`, props, { data: { osmiumSprites: "" } });
}

function face(s: StrikeData, bold: boolean): FontFace {
  const glyphs = strikeGlyphs(s);
  const bytes = buildPixelFont({
    family: s.family, bold, sizePx: s.sizePx,
    ascent: s.ascent, descent: s.descent,
    glyphs: bold ? emboldened(glyphs) : glyphs,
  });
  // The ArrayBuffer itself (buildPixelFont's bytes fill it exactly):
  // TypeScript 5.9 and later won't take a Uint8Array<ArrayBufferLike>.
  return new FontFace(s.family, bytes.buffer as ArrayBuffer,
                      { weight: bold ? "700" : "400" });
}
