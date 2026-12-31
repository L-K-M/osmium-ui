// Disclosure triangle bitmaps, 10 x 10: a 9 x 9 right-pointing or
// down-pointing triangle with a 1px outline, accent-colored fill (q is
// the accent ramp's A1) and a 1px gray shadow offset right and down.
// Drawn here in code from the Mac OS 8 Human Interface Guidelines
// (1997) figures 2-23, 2-24 and 3-32 (pp. 37-39, 84), which show the
// shape and the gray shadow; not captured from Mac OS 8 and not
// measured. The dimmed pair uses the measured 88/dd dimmed palette.
const DISCLOSURE_RIGHT = [
  "0.........",
  "0q0.......",
  "0qqq0.....",
  "0qqqqq0...",
  "0qqqqqqq0.",
  "0qqqqq0888",
  "0qqq0888..",
  "0q0888....",
  "0888......",
  ".8........",
];

const DISCLOSURE_DOWN = [
  "000000000.",
  "0qqqqqqq08",
  ".0qqqqq088",
  ".0qqqqq08.",
  "..0qqq088.",
  "..0qqq08..",
  "...0q088..",
  "...0q08...",
  "....088...",
  ".....8....",
];

const DISCLOSURE_RIGHT_DIMMED = [
  "8.........",
  "8d8.......",
  "8ddd8.....",
  "8ddddd8...",
  "8ddddddd8.",
  "8ddddd8888",
  "8ddd8888..",
  "8d8888....",
  "8888......",
  ".8........",
];

const DISCLOSURE_DOWN_DIMMED = [
  "888888888.",
  "8ddddddd88",
  ".8ddddd888",
  ".8ddddd88.",
  "..8ddd888.",
  "..8ddd88..",
  "...8d888..",
  "...8d88...",
  "....888...",
  ".....8....",
];

/** Name → grid, published as --osm-sprite-<name> by spriteCss(). */
export const DISCLOSURE_SPRITES: Record<string, readonly string[]> = {
  "disclosure-right": DISCLOSURE_RIGHT,
  "disclosure-down": DISCLOSURE_DOWN,
  "disclosure-right-dimmed": DISCLOSURE_RIGHT_DIMMED,
  "disclosure-down-dimmed": DISCLOSURE_DOWN_DIMMED,
};
