// Radio button bitmaps, 12 x 12: a circle with the same Platinum bevel
// as the measured checkbox (black outline, white highlight top/left,
// dd face, 88 shadow bottom/right; pressed 5/7/9; dimmed 8/dd), and a
// centered dot when on or a horizontal bar in the mixed state. Drawn
// here in code from the Mac OS 8 Human Interface Guidelines (1997)
// figures 2-4, 2-5, 3-21 and 3-22 and its 12-pixel circle, 5-pixel gap
// and 2-pixel-below-baseline rules (pp. 24-25, 75-77). Not captured
// from Mac OS 8 and not measured; these are Osmium's own drawings.
const RADIO = [
  "...000000...",
  "..0ffffff0..",
  ".0fdddddd80.",
  "0fdddddddd80",
  "0fdddddddd80",
  "0fdddddddd80",
  "0fdddddddd80",
  "0fdddddddd80",
  "0fdddddddd80",
  ".0fdddddd80.",
  "..08888880..",
  "...000000...",
];

const RADIO_ON = [
  "...000000...",
  "..0ffffff0..",
  ".0fdddddd80.",
  "0fdd0000dd80",
  "0fd000000d80",
  "0fd000000d80",
  "0fd000000d80",
  "0fd000000d80",
  "0fdd0000dd80",
  ".0fdddddd80.",
  "..08888880..",
  "...000000...",
];

const RADIO_PRESSED = [
  "...000000...",
  "..05555550..",
  ".0577777790.",
  "057777777790",
  "057777777790",
  "057777777790",
  "057777777790",
  "057777777790",
  "057777777790",
  ".0577777790.",
  "..09999990..",
  "...000000...",
];

const RADIO_ON_PRESSED = [
  "...000000...",
  "..05555550..",
  ".0577777790.",
  "057700007790",
  "057000000790",
  "057000000790",
  "057000000790",
  "057000000790",
  "057700007790",
  ".0577777790.",
  "..09999990..",
  "...000000...",
];

const RADIO_MIXED = [
  "...000000...",
  "..0ffffff0..",
  ".0fdddddd80.",
  "0fdddddddd80",
  "0fdddddddd80",
  "0fd000000d80",
  "0fd000000d80",
  "0fdddddddd80",
  "0fdddddddd80",
  ".0fdddddd80.",
  "..08888880..",
  "...000000...",
];

const RADIO_MIXED_PRESSED = [
  "...000000...",
  "..05555550..",
  ".0577777790.",
  "057777777790",
  "057777777790",
  "057000000790",
  "057000000790",
  "057777777790",
  "057777777790",
  ".0577777790.",
  "..09999990..",
  "...000000...",
];

const RADIO_DIMMED = [
  "...888888...",
  "..8dddddd8..",
  ".8dddddddd8.",
  "8dddddddddd8",
  "8dddddddddd8",
  "8dddddddddd8",
  "8dddddddddd8",
  "8dddddddddd8",
  "8dddddddddd8",
  ".8dddddddd8.",
  "..8dddddd8..",
  "...888888...",
];

const RADIO_ON_DIMMED = [
  "...888888...",
  "..8dddddd8..",
  ".8dddddddd8.",
  "8ddd8888ddd8",
  "8dd888888dd8",
  "8dd888888dd8",
  "8dd888888dd8",
  "8dd888888dd8",
  "8ddd8888ddd8",
  ".8dddddddd8.",
  "..8dddddd8..",
  "...888888...",
];

const RADIO_MIXED_DIMMED = [
  "...888888...",
  "..8dddddd8..",
  ".8dddddddd8.",
  "8dddddddddd8",
  "8dddddddddd8",
  "8dd888888dd8",
  "8dd888888dd8",
  "8dddddddddd8",
  "8dddddddddd8",
  ".8dddddddd8.",
  "..8dddddd8..",
  "...888888...",
];

/** Name → grid, published as --osm-sprite-<name> by spriteCss(). */
export const RADIO_SPRITES: Record<string, readonly string[]> = {
  radio: RADIO,
  "radio-on": RADIO_ON,
  "radio-pressed": RADIO_PRESSED,
  "radio-on-pressed": RADIO_ON_PRESSED,
  "radio-mixed": RADIO_MIXED,
  "radio-mixed-pressed": RADIO_MIXED_PRESSED,
  "radio-dimmed": RADIO_DIMMED,
  "radio-on-dimmed": RADIO_ON_DIMMED,
  "radio-mixed-dimmed": RADIO_MIXED_DIMMED,
};
