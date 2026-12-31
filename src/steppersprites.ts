// Little arrows bitmaps, 16 x 15 for each half of the 16 x 30
// stacked up/down control: black outline, white highlight, dd face,
// 88 shadow, and a black arrow; pressed uses the push button's 4/6/8
// face with a white arrow; disabled is the 88/dd dimmed pair. Drawn
// here in code from the Mac OS 8 Human Interface Guidelines (1997)
// figures 2-20 and 2-21 (pp. 35-37), which show the stacked arrows,
// their pressed and disabled looks and the clock control's use beside
// an edit field; not captured from Mac OS 8 and not measured.
const STEPPER_UP = [
  "0000000000000000",
  "0ffffffffffffff0",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fddddd0dddddd80",
  "0fdddd000ddddd80",
  "0fddd00000dddd80",
  "0fdd0000000ddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0888888888888880",
  "0000000000000000",
];

const STEPPER_UP_PRESSED = [
  "0000000000000000",
  "0444444444444440",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0466666f66666680",
  "046666fff6666680",
  "04666fffff666680",
  "0466fffffff66680",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0888888888888880",
  "0000000000000000",
];

const STEPPER_UP_DISABLED = [
  "8888888888888888",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddd8ddddddd8",
  "8ddddd888dddddd8",
  "8dddd88888ddddd8",
  "8ddd8888888dddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8888888888888888",
];

const STEPPER_DOWN = [
  "0ffffffffffffff0",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdd0000000ddd80",
  "0fddd00000dddd80",
  "0fdddd000ddddd80",
  "0fddddd0dddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0fdddddddddddd80",
  "0888888888888880",
  "0000000000000000",
];

const STEPPER_DOWN_PRESSED = [
  "0444444444444440",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0466fffffff66680",
  "04666fffff666680",
  "046666fff6666680",
  "0466666f66666680",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0466666666666680",
  "0888888888888880",
  "0000000000000000",
];

const STEPPER_DOWN_DISABLED = [
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8ddd8888888dddd8",
  "8dddd88888ddddd8",
  "8ddddd888dddddd8",
  "8dddddd8ddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8dddddddddddddd8",
  "8888888888888888",
];

/** Name → grid, published as --osm-sprite-<name> by spriteCss(). */
export const STEPPER_SPRITES: Record<string, readonly string[]> = {
  "stepper-up": STEPPER_UP,
  "stepper-up-pressed": STEPPER_UP_PRESSED,
  "stepper-up-disabled": STEPPER_UP_DISABLED,
  "stepper-down": STEPPER_DOWN,
  "stepper-down-pressed": STEPPER_DOWN_PRESSED,
  "stepper-down-disabled": STEPPER_DOWN_DISABLED,
};
