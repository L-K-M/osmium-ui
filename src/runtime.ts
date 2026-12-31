// State shared by every copy of Osmium UI loaded in one page (two
// bundles of the library, say): installOsmium() runs its sprites,
// keyboard tracking and fonts once, setAppearance() is one setting, and
// a sprite registered to follow the accent is redrawn no matter which
// copy calls setAppearance(). Stored on globalThis under a versioned
// symbol, keyed to the document it was made for.
import type { Appearance } from "./appearance.js";
import type { Palette } from "./sprites.js";

export interface RuntimeState {
  readonly document: Document;
  /** List styles and active row IDs share a namespace across bundles. */
  listSeq: number;
  /** installOsmium()'s pending or settled attempt. */
  installed: Promise<void> | null;
  /** Sprites and keyboard tracking have been added to the page. */
  runtimeAdded: boolean;
  /** The <style> holding the built-in sprites, while it is in the page. */
  spriteStyle: HTMLStyleElement | null;
  /** The faces installOsmium() added, to take out if the page is reset. */
  faces: FontFace[];
  /** The page's appearance; null until first used. */
  appearance: Appearance | null;
  /** App sprites registered to follow the accent. */
  following: Map<string, {
    readonly rows: readonly string[]; readonly palette: Palette;
  }>;
}

const RUNTIME_KEY = Symbol.for("osmium-ui.runtime.v1");

/** The runtime state for `document`, making one if this is the first
 * copy of the library to ask (or the document changed). */
export function runtime(): RuntimeState {
  const g = globalThis as unknown as Record<symbol, RuntimeState | undefined>;
  let state = g[RUNTIME_KEY];
  if (!state || state.document !== document) {
    state = {
      document, listSeq: 0,
      installed: null, runtimeAdded: false, spriteStyle: null,
      faces: [], appearance: null, following: new Map(),
    };
    g[RUNTIME_KEY] = state;
  }
  return state;
}
