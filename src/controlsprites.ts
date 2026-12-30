import { RADIO_SPRITES } from "./radiosprites.js";
import { DISCLOSURE_SPRITES } from "./disclosuresprites.js";
import { STEPPER_SPRITES } from "./steppersprites.js";

// Mac OS 8.0 control bitmaps: push buttons, checkboxes, sliders,
// scroll bars, pop-up buttons, bevel buttons and the menu bar's
// corners, copied from a running Mac OS 8.0 (Keyboard and General
// Controls control panels, Finder windows, an alert) and from
// guidebookgallery.org screenshots (Open dialog, Monitors & Sound,
// Desktop Pictures). Tabs come from Mac OS 8.5, help balloons from an
// emulated Mac OS 8.0, and the chasing arrows from Mac OS 8.0's
// Appearance Extension (see below). Same palette keys as sprites.ts.
//
// Scroll and slider thumbs are drawn in the accent ramp, so
// setAppearance (appearance.ts) can redraw them: the top-left corner
// and grip gleams A0 (w), top and left edges A1 (q), face A2 (p),
// bottom and right edges A3 (m), grip shadows A4 (l). Pressed, each
// role moves one entry darker and the grip shadow is A6 (n). The
// Lavender pixels were measured; the roles for other accents follow
// Mozilla's reverse engineering of Mac OS 8.5 and later with the Gold
// table (bugzilla.mozilla.org bug 46174, comment of 2000-07-30). No
// Mac OS 8.0 thumb in another accent was measured.
//
// Variable-width controls are stored as 9-slices: the columns (and for
// bevel buttons, rows) either side of the single middle one are the
// fixed ends; osmium.css stretches the middle with border-image, so
// every width stays pixel-exact.

// ---- push buttons: 4 | 1 | 4 columns, 20 rows -----------------------
// Normal and dimmed from the Open dialog ("Desktop", "Eject"), pressed
// from an alert's OK button. The anti-aliased corner pixels are the
// fixed 22 gray on any background.

const BUTTON = [
  "..20002..",
  ".0bdddb0.",
  "2bffffdb2",
  "0dffdda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddda70",
  "0dfddaa70",
  "2bdaaa772",
  ".0b77770.",
  "..20002..",
];

const BUTTON_PRESSED = [
  "..20002..",
  ".0444440.",
  "244555672",
  "045566780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045666780",
  "045667780",
  "246777882",
  ".0788880.",
  "..20002..",
];

const BUTTON_DISABLED = [
  "..88888..",
  ".8ddddd8.",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  "8ddddddd8",
  ".8ddddd8.",
  "..88888..",
];

// Default button: the button inside its 3px ring, 7 | 1 | 7 columns,
// 26 rows (the alert's OK button, released and pressed).

const BUTTON_DEFAULT = [
  "...200000002...",
  "..0ddddddddc0..",
  ".0ddaaaaaaaab0.",
  "2dda7200027aa82",
  "0da70bdddb07a70",
  "0da2bffffdb2a70",
  "0da0dffdda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddda70a70",
  "0da0dfddaa70a70",
  "0da2bdaaa772a70",
  "0da70b777707a70",
  "2caa7200027a872",
  ".0baaaaaaaa870.",
  "..08777777770..",
  "...200000002...",
];

const BUTTON_DEFAULT_PRESSED = [
  "...200000002...",
  "..0ddddddddc0..",
  ".0ddaaaaaaaab0.",
  "2dda7200027aa82",
  "0da704444407a70",
  "0da244555672a70",
  "0da045566780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045666780a70",
  "0da045667780a70",
  "0da246777882a70",
  "0da707888807a70",
  "2caa7200027a872",
  ".0baaaaaaaa870.",
  "..08777777770..",
  "...200000002...",
];

// ---- checkboxes: 12 x 12 box, the check overhangs 2px right ---------
// Keyboard control panel (on the dd dialog face) and General Controls
// in an inactive window for the dimmed pair.

const CHECKBOX = [
  "000000000000..",
  "0fffffffffd0..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0d8888888880..",
  "000000000000..",
];

const CHECKBOX_ON = [
  "000000000000..",
  "0fffffffffd00.",
  "0fdddddddd007a",
  "0fddddddd000a.",
  "0fdddddd0050..",
  "0f00ddd00770..",
  "0fd00d007a80..",
  "0fda0007ad80..",
  "0fdda07add80..",
  "0fddd7addd80..",
  "0d8888888880..",
  "000000000000..",
];

const CHECKBOX_PRESSED = [
  "000000000000..",
  "055555555570..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "079999999990..",
  "000000000000..",
];

const CHECKBOX_ON_PRESSED = [
  "000000000000..",
  "0555555555700.",
  "05777777770057",
  "0577777770007.",
  "057777770040..",
  "050077700450..",
  "057007004590..",
  "057500045790..",
  "057750457790..",
  "057774577790..",
  "079999999990..",
  "000000000000..",
];

const CHECKBOX_DIMMED = [
  "888888888888..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "888888888888..",
];

const CHECKBOX_ON_DIMMED = [
  "888888888888..",
  "8dddddddddd88.",
  "8ddddddddd88..",
  "8dddddddd888..",
  "8ddddddd88d8..",
  "8d88ddd88dd8..",
  "8dd88d88ddd8..",
  "8ddd888dddd8..",
  "8dddd8ddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "888888888888..",
];

// Mixed state: the measured frame with the HIG figure 2-8 horizontal
// bar (not captured from a running system).
const CHECKBOX_MIXED = [
  "000000000000..",
  "0fffffffffd0..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fd000000d80..",
  "0fd000000d80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0fdddddddd80..",
  "0d8888888880..",
  "000000000000..",
];

const CHECKBOX_MIXED_PRESSED = [
  "000000000000..",
  "055555555570..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "057000000790..",
  "057000000790..",
  "057777777790..",
  "057777777790..",
  "057777777790..",
  "079999999990..",
  "000000000000..",
];

const CHECKBOX_MIXED_DIMMED = [
  "888888888888..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dd888888dd8..",
  "8dd888888dd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "8dddddddddd8..",
  "888888888888..",
];

// ---- slider (Keyboard, "Key Repeat Rate") ---------------------------
// Track: 3 | 1 | 5 columns, 7 rows — an engraved groove with a 22
// outline and chamfered ends. The thumb (15 x 16) points down at the
// tick marks, which hang 13px below the track's top row.

const SLIDER_TRACK = [
  ".aaaaa...",
  "aa2222f..",
  "a2aaaa2f.",
  "a2aaaa2f.",
  "a2aaaa2f.",
  ".f2222ff.",
  "..fffff..",
];

const SLIDER_TRACK_DIMMED = [
  ".........",
  "..7777...",
  ".7bbbb7..",
  ".7bbbb7..",
  ".7bbbb7..",
  "..7777...",
  ".........",
];

const SLIDER_THUMB = [
  ".0000000000000.",
  "0wqqqqqqqqqqqp0",
  "0qpppppppppppm0",
  "0qppwpwpwppppm0",
  "0qppqlqlqlpppm0",
  "0qppqlqlqlpppm0",
  "0qppqlqlqlpppm0",
  "0qppqlqlqlpppm0",
  "0qppqlqlqlpppm0",
  "0qppplplplpppm0",
  ".0mpppppppppm0.",
  "..0mpppppppm0..",
  "...0mpppppm0...",
  "....0mpppm0....",
  ".....0mmm0.....",
  "......000......",
];

const SLIDER_THUMB_PRESSED = [
  ".0000000000000.",
  "0qpppppppppppm0",
  "0pmmmmmmmmmmml0",
  "0pmmqmqmqmmmml0",
  "0pmmpnpnpnmmml0",
  "0pmmpnpnpnmmml0",
  "0pmmpnpnpnmmml0",
  "0pmmpnpnpnmmml0",
  "0pmmpnpnpnmmml0",
  "0pmmmnmnmnmmml0",
  ".0lmmmmmmmmml0.",
  "..0lmmmmmmml0..",
  "...0lmmmmml0...",
  "....0lmmml0....",
  ".....0lll0.....",
  "......000......",
];

const SLIDER_THUMB_DIMMED = [
  ".7777777777777.",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  "7ddddddddddddd7",
  ".7ddddddddddd7.",
  "..7ddddddddd7..",
  "...7ddddddd7...",
  "....7ddddd7....",
  ".....7ddd7.....",
  "......777......",
];

const SLIDER_TICK = [
  "ff.",
  "f08",
  "f08",
  "f08",
  "f08",
  "f08",
  "f08",
  ".88",
];

// Dimmed ticks: the measured tick's white/black/88 remapped to the
// dimmed palette (dd highlight, 88 line) of the measured dimmed
// checkbox, track and thumb. Derived, not captured.
const SLIDER_TICK_DIMMED = [
  "dd.",
  "d88",
  "d88",
  "d88",
  "d88",
  "d88",
  "d88",
  ".88",
];

// ---- vertical scroll bar, 16 columns ---------------------------------
// Arrows are 16 rows including the bar's end line and the separator
// they share with the track. The thumb is 17 rows: its black top and
// bottom lines overlap the separators at either end of its travel.
// Mac OS 8.0 thumbs are fixed-size (proportional thumbs came in 8.5).
// SCROLL_TRACK is the sunken track's first two rows, then the row that
// repeats; the same two rows shade the track again below the thumb.

const SCROLL_UP = [
  "0000000000000000",
  "0fffffffffffffd0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddd00dddddb0",
  "0fdddd0000ddddb0",
  "0fddd000000dddb0",
  "0fdd00000000ddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0dbbbbbbbbbbbbb0",
  "0000000000000000",
];

const SCROLL_UP_PRESSED = [
  "0000000000000000",
  "0555555555555570",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0577777007777790",
  "0577770000777790",
  "0577700000077790",
  "0577000000007790",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0799999999999990",
  "0000000000000000",
];

const SCROLL_UP_DIMMED = [
  "0000000000000000",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeee88eeeeee0",
  "0eeeee8888eeeee0",
  "0eeee888888eeee0",
  "0eee88888888eee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0555555555555550",
];

const SCROLL_DOWN = [
  "0000000000000000",
  "0fffffffffffffd0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fdd00000000ddb0",
  "0fddd000000dddb0",
  "0fdddd0000ddddb0",
  "0fddddd00dddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0fddddddddddddb0",
  "0dbbbbbbbbbbbbb0",
  "0000000000000000",
];

// Not captured: the pressed up arrow with the down arrow's triangle.

const SCROLL_DOWN_PRESSED = [
  "0000000000000000",
  "0555555555555570",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0577000000007790",
  "0577700000077790",
  "0577770000777790",
  "0577777007777790",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0577777777777790",
  "0799999999999990",
  "0000000000000000",
];

const SCROLL_DOWN_DIMMED = [
  "0555555555555550",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eee88888888eee0",
  "0eeee888888eeee0",
  "0eeeee8888eeeee0",
  "0eeeeee88eeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0eeeeeeeeeeeeee0",
  "0000000000000000",
];

const SCROLL_THUMB = [
  "0000000000000000",
  "0wqqqqqqqqqqqqp0",
  "0qppppppppppppm0",
  "0qppppppppppppm0",
  "0qppwqqqqqqpppm0",
  "0qppplllllllppm0",
  "0qppwqqqqqqpppm0",
  "0qppplllllllppm0",
  "0qppwqqqqqqpppm0",
  "0qppplllllllppm0",
  "0qppwqqqqqqpppm0",
  "0qppplllllllppm0",
  "0qppppppppppppm0",
  "0qppppppppppppm0",
  "0qppppppppppppm0",
  "0pmmmmmmmmmmmmm0",
  "0000000000000000",
];

const SCROLL_THUMB_PRESSED = [
  "0000000000000000",
  "0qppppppppppppm0",
  "0pmmmmmmmmmmmml0",
  "0pmmmmmmmmmmmml0",
  "0pmmqppppppmmml0",
  "0pmmmnnnnnnnmml0",
  "0pmmqppppppmmml0",
  "0pmmmnnnnnnnmml0",
  "0pmmqppppppmmml0",
  "0pmmmnnnnnnnmml0",
  "0pmmqppppppmmml0",
  "0pmmmnnnnnnnmml0",
  "0pmmmmmmmmmmmml0",
  "0pmmmmmmmmmmmml0",
  "0pmmmmmmmmmmmml0",
  "0mlllllllllllll0",
  "0000000000000000",
];

const SCROLL_TRACK = [
  "07777777777777c0",
  "0788888888888bc0",
  "078aaaaaaaaaabc0",
];

// ---- horizontal scroll bar, 16 rows ----------------------------------
// The vertical bar's parts with rows and columns swapped. Platinum's
// light comes from the top left, so the swap keeps every bevel lit the
// same way: the left arrow is the up arrow transposed, the right arrow
// the down arrow, and so on. A Mac OS 8.0 Desktop Pictures screenshot
// (the scroll bar under its preview) matches pixel for pixel.

/** `rows` with rows and columns swapped. */
function transpose(rows: readonly string[]): string[] {
  const w = rows[0]?.length ?? 0;
  return Array.from({ length: w }, (_, x) =>
    rows.map((r) => r[x]).join(""));
}

// ---- pop-up button (Keyboard, "Script:"), 19 rows --------------------
// 4 | 1 | 22 columns: the right slice is the arrow section, starting at
// its separator. Pressed, only the arrow section changes — the menu
// covers the rest (and its outline and shadow are in this capture).

const POPUP = [
  "..20000000000000000000002..",
  ".0fffdddddddddddddddddddb0.",
  "2fdddadfffffffffffffffffda2",
  "0fdddadfdddddddddddddddda70",
  "0fdddadfddddddd0dddddddda70",
  "0fdddadfdddddd000ddddddda70",
  "0fdddadfddddd00000dddddda70",
  "0fdddadfdddd0000000ddddda70",
  "0fdddadfdddddddddddddddda70",
  "0fdddadfdddddddddddddddda70",
  "0fdddadfdddd0000000ddddda70",
  "0fdddadfddddd00000dddddda70",
  "0fdddadfdddddd000ddddddda70",
  "0fdddadfddddddd0dddddddda70",
  "0fdddadfdddddddddddddddda70",
  "0fdddadfdddddddddddddddda70",
  "2fdddaddaaaaaaaaaaaaaaaa772",
  ".0aaaab7777777777777777770.",
  "..20000000000000000000002..",
];

const POPUP_DISABLED = [
  "..88888888888888888888888..",
  ".8dddaddddddddddddddddddd8.",
  "8ddddadddddddddddddddddddd8",
  "8ddddadddddddddddddddddddd8",
  "8ddddaddddddddd8dddddddddd8",
  "8ddddadddddddd888ddddddddd8",
  "8ddddaddddddd88888dddddddd8",
  "8ddddadddddd8888888ddddddd8",
  "8ddddadddddddddddddddddddd8",
  "8ddddadddddddddddddddddddd8",
  "8ddddadddddd8888888ddddddd8",
  "8ddddaddddddd88888dddddddd8",
  "8ddddadddddddd888ddddddddd8",
  "8ddddaddddddddd8dddddddddd8",
  "8ddddadddddddddddddddddddd8",
  "8ddddadddddddddddddddddddd8",
  "8ddddadddddddddddddddddddd8",
  ".8dddaddddddddddddddddddd8.",
  "..88888888888888888888888..",
];

const POPUP_PRESSED = [
  "00000000000000000002..",
  "044444444444444444440.",
  "0255555555555555555682",
  "0256666666666666666780",
  "0256666666f66666666780",
  "025666666fff6666666780",
  "02566666fffff666666780",
  "0256666fffffff66666780",
  "0256666666666666666780",
  "0256666666666666666780",
  "0256666fffffff66666780",
  "02566666fffff666666780",
  "025666666fff6666666780",
  "0256666666f66666666780",
  "0256666666666666666780",
  "0256666666666666666780",
  "0267777777777777777882",
  "028888888888888888880.",
  "22000000000000000002..",
];

// ---- bevel buttons (Monitors & Sound), 40 x 40 as a 3 | 1 | 3 slice --
// The icon sits on the face; "selected" is the pushed-in pane button.

const BEVEL = [
  ".00000.",
  "0fdddb0",
  "0dffc80",
  "0dfda80",
  "0dca880",
  "0b88850",
  ".00000.",
];

const BEVEL_SELECTED = [
  ".00000.",
  "0444470",
  "0455790",
  "0457890",
  "0478890",
  "0799990",
  ".00000.",
];

// ---- menu bar: the screen's rounded top corners, over its ends ------
// From a Mac OS 8.0 capture.

const MENUBAR_CORNER_LEFT = [
  "000005ad",
  "0005afff",
  "005dfddd",
  "05dfdddd",
  "0afddddd",
  "5fdddddd",
  "afdddddd",
  "dfdddddd",
];

const MENUBAR_CORNER_RIGHT = [
  "da500000",
  "dcb85000",
  "dddb8500",
  "ddddb850",
  "dddddb80",
  "dddddda5",
  "ddddddb7",
  "ddddddc8",
];

// ---- tabs: 11 | 1 | 12 columns ----------------------------------------
// From 1:1 screenshots of Mac OS 8.5's Appearance control panel, the
// first release to put tab controls in the system's own panels (8.0's
// switch panes with bevel buttons). A tab is its title plus these ends;
// the slanted sides step one pixel every three rows. The back tabs are
// 21 rows on the dd dialog face. The front tab is 24: its last three
// rows cover the pane's black, cc and white top rows, opening the tab
// into the ee pane. Pressed and inactive-window tabs weren't captured,
// so tabs have no pressed look and stay as they are in an inactive
// window.

const TAB = [
  "..........2000..........",
  "........20acba00........",
  ".......2acddddd80.......",
  "......2acdcccccb43......",
  "......0cdccccccca0......",
  ".....2adccccccccb43.....",
  ".....0cdccccccccc80.....",
  ".....0cdccccccccca0.....",
  "....2adccccccccccb43....",
  "....0cdccccccccccc80....",
  "....0cdccccccccccca0....",
  "...2adccccccccccccb43...",
  "...0cdccccccccccccc80...",
  "...0cdccccccccccccca0...",
  "..2adccccccccccccccb43..",
  "..0cdccccccccccccccc80..",
  "..0cdccccccccccccccca0..",
  ".2adccccccccccccccccb43.",
  ".0cdccccccccccccccccc80.",
  ".0cdccccccccccccccccca0.",
  "0adccccccccccccccccccb40",
];

const TAB_FRONT = [
  "..........2000..........",
  "........20bccb00........",
  ".......2bcffffd80.......",
  "......2bffeeeeeb42......",
  "......0cfeeeeeed80......",
  ".....2bfeeeeeeeeb42.....",
  ".....0cfeeeeeeeed80.....",
  ".....0cfeeeeeeeed80.....",
  "....2bfeeeeeeeeeeb42....",
  "....0cfeeeeeeeeeed80....",
  "....0cfeeeeeeeeeed80....",
  "...2bfeeeeeeeeeeeeb42...",
  "...0cfeeeeeeeeeeeed80...",
  "...0cfeeeeeeeeeeeed80...",
  "..2bfeeeeeeeeeeeeeeb42..",
  "..0cfeeeeeeeeeeeeeed80..",
  "..0cfeeeeeeeeeeeeeed80..",
  ".2bfeeeeeeeeeeeeeeeeb42.",
  ".0cfeeeeeeeeeeeeeeeed80.",
  ".0cfeeeeeeeeeeeeeeeed80.",
  "2bfeeeeeeeeeeeeeeeeeeb40",
  "0cfeeeeeeeeeeeeeeeeeedb0",
  "cceeeeeeeeeeeeeeeeeeeecc",
  "feeeeeeeeeeeeeeeeeeeeeef",
];

// ---- help balloons: a 6 | 1 | 7 slice and eight tail overlays -------
// From Mac OS 8.0 in the Infinite Mac emulator
// (infinitemac.org/1997/Mac%20OS%208.0), its 640 x 480 framebuffer
// captured 1:1 with Help > Show Balloons on. Each balloon was diffed
// against a balloon-free capture of the same screen, the pointer
// masked out. Rectangles below are the balloon's outline in screen
// pixels, left,top-right,bottom inclusive. Balloons are pure black and
// white, so the emulator's gamma doesn't touch them, and the shape is
// the same in System 7.5.3, Mac OS 8.5 and 9.0 (0 differing pixels on
// their File and Help menu balloons).
//
// The body: a white rounded rectangle, a 1px black outline, and a 1px
// black shadow outside its right and bottom edges only. The corners
// are the consensus of 14 to 17 captures each; the corners aren't
// mirror images of one another (row 0 starts 5px in on the left, 4px
// before the outline on the right).
//
// A tail overlays the body at a fixed offset from one outline corner
// pixel (balloon.ts TAILS and osmium.css place them); '.' leaves the
// body showing, so the white mouth that opens the outline is part of
// the overlay. Help Manager variation code, capture and outline:
//   left-top (0)     e_winTL_b 78,58-198,129; v_title_b 118,62-257,169
//   top-left (1)     f_help_b and c_help_b 231,38-370,121; c_file_b
//                    53,38-192,133; f_view_b 89,38-228,133 (the
//                    research manifest's bottom of 131 is wrong)
//   top-right (2)    f_app_b 458,38-616,133; d_infhd_b 434,149-592,268
//   right-top (3)    c_saved_b 444,165-564,248, the only complete one
//   right-bottom (4) g_actBR_b 463,313-602,420, over an active title
//                    bar: white pixels enclosed by the tail are taken
//                    as fill, outside ones as transparent
//   bottom-right (5) d_trash_b 395,288-592,431; d_outside_b
//                    434,120-592,239; h_saved_b and d_saved_b
//                    434,56-592,175 (the same balloon, pointer in
//                    different places), whose tip pixels lie on white
//                    desktop; d_trash_b's last two and d_outside_b's
//                    last tip pixel fall on a black icon label
//   bottom-left (6)  v_net_b 472,371-592,454 (e_strip1_b and e_strip2_b
//                    agree up to where the Control Strip covers the tip)
//   left-bottom (7)  g_actBL_b 288,313-427,420, pinstripes as for (4)
// Rebuilt from these grids, every clean capture listed reproduces with
// 0 differing frame and tail pixels. That is a fit to the captures the
// grids were merged from, not an independent check.

const BALLOON = [
  ".....0000.....",
  "...000ff000...",
  "..00ffffff00..",
  ".00ffffffff00.",
  ".0fffffffff00.",
  "00ffffffffff00",
  "0fffffffffff00",
  "0ffffffffff000",
  "00fffffffff000",
  ".0ffffffff000.",
  ".00ffffff0000.",
  "..000ff00000..",
  "...00000000...",
  ".....0000.....",
];

const BALLOON_LEFT_TOP = [
  "0................",
  ".00..............",
  "..000............",
  "...0000..........",
  "....00000........",
  ".....00f000......",
  "......00ff000....",
  ".......00fff000..",
  "........00ffff00.",
  ".........00ffffff",
  "..........00fffff",
  "...........00ffff",
  "............00fff",
  ".............00ff",
  "..............00f",
  "...............0.",
];

const BALLOON_TOP_LEFT = [
  "0................",
  ".0...............",
  ".00..............",
  "..00.............",
  "..000............",
  "...000...........",
  "...0000..........",
  "....0f00.........",
  "....00f00........",
  ".....0ff00.......",
  ".....00ff00......",
  "......0fff00.....",
  "......00fff00....",
  ".......0ffff00...",
  ".......00ffff00..",
  "........0fffff00.",
  "........0ffffff00",
  ".........fffffff.",
];

const BALLOON_TOP_RIGHT = [
  "...............0",
  "..............0.",
  ".............00.",
  "............00..",
  "...........000..",
  "..........000...",
  ".........0000...",
  "........0000....",
  ".......00000....",
  "......00000.....",
  ".....00f000.....",
  "....00f000......",
  "...00ff000......",
  "..00ff000.......",
  ".00fff000.......",
  "00ffff00........",
  ".ffffff.........",
];

const BALLOON_RIGHT_TOP = [
  "..................0",
  "................00.",
  "..............000..",
  "............0000...",
  "..........00000....",
  "........000000.....",
  "......0000000......",
  "....000f0000.......",
  "f.000ff0000........",
  "ffffff0000.........",
  "fffff0000..........",
  "ffff0000...........",
  "fff0000............",
  "ff0000.............",
  "f.000..............",
  "..00...............",
  "..0................",
];

const BALLOON_RIGHT_BOTTOM = [
  "f.0.................",
  "ff00................",
  "fff00...............",
  "ffff00..............",
  "fffff00.............",
  "ffffff00............",
  "fffffff00...........",
  "..0fffff00..........",
  "..000ffff00.........",
  "...0000fff00........",
  ".....0000ff00.......",
  ".......0000f00......",
  ".........000000.....",
  "...........00000....",
  ".............0000...",
  "...............000..",
  ".................00.",
  "...................0",
];

const BALLOON_BOTTOM_RIGHT = [
  "fffffff..........",
  ".ffffff..........",
  "00fffff00........",
  ".00ffff00........",
  "..00ffff00.......",
  "...00fff00.......",
  "....00fff00......",
  ".....00ff00......",
  "......00ff00.....",
  ".......00f00.....",
  "........00f00....",
  ".........0000....",
  "..........0000...",
  "...........000...",
  "............000..",
  ".............00..",
  "..............00.",
  "...............0.",
  "................0",
];

const BALLOON_BOTTOM_LEFT = [
  ".........fffffff..",
  "..........fffff...",
  ".........0ffff0000",
  "........00fff0000.",
  "........0fff0000..",
  ".......00ff0000...",
  ".......0ff0000....",
  "......00f0000.....",
  "......0f0000......",
  ".....000000.......",
  ".....00000........",
  "....00000.........",
  "....0000..........",
  "...0000...........",
  "...000............",
  "..000.............",
  "..00..............",
  ".00...............",
  ".0................",
  "0.................",
];

const BALLOON_LEFT_BOTTOM = [
  "................0.",
  "...............00f",
  "..............00ff",
  ".............00fff",
  "............00ffff",
  "...........00fffff",
  "..........00ffffff",
  ".........00ff0000f",
  "........00f000000.",
  ".......00000000...",
  "......0000000.....",
  ".....000000.......",
  "....00000.........",
  "...0000...........",
  "..000.............",
  ".00...............",
  "0.................",
];

// Dimmed default button — not captured: the dimmed button inside a
// ring drawn the way dimmed controls are (88 outline on the flat face).
const dimRing = (px: string): string =>
  px.replace(/[^.02]/g, "d").replace(/[02]/g, "8");
const BUTTON_DEFAULT_DISABLED = BUTTON_DEFAULT.map((row, y) =>
  y >= 3 && y < 23
    ? dimRing(row.slice(0, 3)) + BUTTON_DISABLED[y - 3]!.replace(/\./g, "d") +
      dimRing(row.slice(12))
    : dimRing(row));

// ---- list view sort order button (Finder 8.1), 16 x 21 --------------
// The "pyramid" button over a Finder list's vertical scroll bar, in the
// list's normal order. No Mac OS 8.x capture was found; this is Mac OS
// 9.0, 1:1 Platinum: Sherlock 2 (guidebookgallery search/macos90-1-2,
// x=464..479 y=119..139, all 16 columns) and the Finder (filemanager/
// macos90-1-4, x=539..553 y=43..63, where the 16th column is under the
// window content's black edge) agree pixel for pixel. osmium.css shows
// the first 15 columns, the Finder's layering.
const SORTDIR = [
  "6666666666666665",
  "6fffffffffffffc3",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fccccc45ccccc83",
  "6fcccccbbccccc83",
  "6fcccc4220cccc83",
  "6fccccbbbbcccc83",
  "6fccc421110ccc83",
  "6fcccbbbbbbccc83",
  "6fcc42111110cc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6fcccccccccccc83",
  "6c88888888888883",
  "5333333333333333",
];

// Reversed order: APPROXIMATION, never captured. Mac Secrets (5th ed.,
// 1999, p. 31) says a click "flips the pyramid indicator upside-down".
// The glyph is four steps, each a dark line (4, 2, 1s, 0 from left to
// right) over a bb shade line of the same width; the base has no shade.
// Mirroring the rows would put every shade line above its step and so
// reverse the lighting. This stacks the same steps widest first, each
// still over its own shade, down to the tip (rows 6 to 12).
const SORTDIR_REVERSED = [
  ...SORTDIR.slice(0, 6),
  "6fcc42111110cc83",
  "6fccbbbbbbbbcc83",
  "6fccc421110ccc83",
  "6fcccbbbbbbccc83",
  "6fcccc4220cccc83",
  "6fccccbbbbcccc83",
  "6fccccc45ccccc83",
  ...SORTDIR.slice(13),
];

// ---- chasing arrows: eight 16 x 16 frames ---------------------------
// The Appearance Manager's asynchronous arrows (kControlChasingArrowsProc,
// procID 112). Mac OS 8.0's Appearance Extension draws them in CDEF 7
// "Chasing Arrows" (2439 bytes; identical bitmaps in Mac OS 8.1's
// Appearance Extension): eight 1-bit 16 x 16 bitmaps from byte 0x778
// of the resource data, 64 bytes a frame (the image, 2 bytes a row,
// then an identical copy the CDEF never reads). The CDEF erases the
// control's rectangle with its embedder's background and CopyBits the
// frame srcOr in black, or in RGB 8888/8888/8888 when the control is
// inactive or disabled on a screen of 256 colors (or 16 grays) or
// more. So '0' below is the image's set bits, '.' the background, and
// the inactive frames are the same bits in 88.
// Checked against Mac OS 8.0's Finder in the Infinite Mac emulator
// (infinitemac.org/1997/Mac%20OS%208.0), its canvas sampled at 60 Hz
// while the Finder expanded every folder of a list-view window: the
// header's arrows at screen 34,76-49,91 (the header's top left pixel
// at 30,74). All eight frames, black while the window was active (96
// steps) and 88 after another window was clicked (24 steps), match
// these grids with 0 differing pixels. chasingarrows.ts has the timing.
const ARROWS: readonly (readonly string[])[] = [
  [ // frame 0, CDEF 7 bytes 0x778-0x797
    ".......0........",
    ".......00.......",
    "......0000......",
    "....00.00.......",
    "...0...0........",
    "...0........0...",
    "..0..........0..",
    "..0..........0..",
    "..0..........0..",
    "..0..........0..",
    "...0........0...",
    "........0...0...",
    ".......00.00....",
    "......0000......",
    ".......00.......",
    "........0.......",
  ],
  [ // frame 1, CDEF 7 bytes 0x7b8-0x7d7
    "................",
    ".........0......",
    "......00000.....",
    "....00..0000....",
    "...0....0.......",
    "...0............",
    "..0.............",
    "..0..........0..",
    "..0..........0..",
    ".............0..",
    "............0...",
    ".......0....0...",
    "....0000..00....",
    ".....00000......",
    "......0.........",
    "................",
  ],
  [ // frame 2, CDEF 7 bytes 0x7f8-0x817
    "................",
    "................",
    "......0000..0...",
    "....00....000...",
    "...0......000...",
    "...0........0...",
    "..0.............",
    "................",
    "................",
    ".............0..",
    "...0........0...",
    "...000......0...",
    "...000....00....",
    "...0..0000......",
    "................",
    "................",
  ],
  [ // frame 3, CDEF 7 bytes 0x838-0x857
    "................",
    "................",
    "......0000......",
    "....00....00....",
    "...0........0.0.",
    "............000.",
    "...........000..",
    ".............0..",
    "..0.............",
    "..000...........",
    ".000............",
    ".0.0........0...",
    "....00....00....",
    "......0000......",
    "................",
    "................",
  ],
  [ // frame 4, CDEF 7 bytes 0x878-0x897
    "................",
    "................",
    "......0000......",
    ".....0....00....",
    "............0...",
    "............0...",
    "..0..........0..",
    ".000.......00000",
    "00000.......000.",
    "..0..........0..",
    "...0............",
    "...0............",
    "....00....0.....",
    "......0000......",
    "................",
    "................",
  ],
  [ // frame 5, CDEF 7 bytes 0x8b8-0x8d7
    "................",
    "................",
    ".......000......",
    "..........00....",
    "...0........0...",
    "..00........0...",
    ".000.........0..",
    "..000........0..",
    "..0........000..",
    "..0.........000.",
    "...0........00..",
    "...0........0...",
    "....00..........",
    "......000.......",
    "................",
    "................",
  ],
  [ // frame 6, CDEF 7 bytes 0x8f8-0x917
    "................",
    "................",
    ".........0......",
    "..0000....00....",
    "...00.......0...",
    "...00.......0...",
    "..0..........0..",
    "..0..........0..",
    "..0..........0..",
    "..0..........0..",
    "...0.......00...",
    "...0.......00...",
    "....00....0000..",
    "......0.........",
    "................",
    "................",
  ],
  [ // frame 7, CDEF 7 bytes 0x938-0x957
    "................",
    "....00..........",
    ".....000........",
    "....000....0....",
    "...0..0.....0...",
    "...0........0...",
    "..0..........0..",
    "..0..........0..",
    "..0..........0..",
    "..0..........0..",
    "...0........0...",
    "...0.....0..0...",
    "....0....000....",
    "........000.....",
    "..........00....",
    "................",
  ],
];
/** The frames side by side, 128 x 16: frame k at x = 16k. */
const arrowsSheet = (ink: string): string[] =>
  ARROWS[0]!.map((_, y) => ARROWS.map((f) => f[y]!).join("")
    .replace(/0/g, ink));

/** Name → grid, published as --osm-sprite-<name> by spriteCss(). */
export const CONTROL_SPRITES: Record<string, readonly string[]> = {
  button: BUTTON,
  "button-pressed": BUTTON_PRESSED,
  "button-disabled": BUTTON_DISABLED,
  "button-default": BUTTON_DEFAULT,
  "button-default-pressed": BUTTON_DEFAULT_PRESSED,
  "button-default-disabled": BUTTON_DEFAULT_DISABLED,
  checkbox: CHECKBOX,
  "checkbox-on": CHECKBOX_ON,
  "checkbox-pressed": CHECKBOX_PRESSED,
  "checkbox-on-pressed": CHECKBOX_ON_PRESSED,
  "checkbox-dimmed": CHECKBOX_DIMMED,
  "checkbox-on-dimmed": CHECKBOX_ON_DIMMED,
  "checkbox-mixed": CHECKBOX_MIXED,
  "checkbox-mixed-pressed": CHECKBOX_MIXED_PRESSED,
  "checkbox-mixed-dimmed": CHECKBOX_MIXED_DIMMED,
  "slider-track": SLIDER_TRACK,
  "slider-track-dimmed": SLIDER_TRACK_DIMMED,
  "slider-thumb": SLIDER_THUMB,
  "slider-thumb-pressed": SLIDER_THUMB_PRESSED,
  "slider-thumb-dimmed": SLIDER_THUMB_DIMMED,
  // One tick per 25px tile: the ticks under a 100-step slider.
  "slider-ticks": SLIDER_TICK.map((r) => r.padEnd(25, ".")),
  "slider-ticks-dimmed": SLIDER_TICK_DIMMED.map((r) => r.padEnd(25, ".")),
  "scroll-up": SCROLL_UP,
  "scroll-up-pressed": SCROLL_UP_PRESSED,
  "scroll-up-dimmed": SCROLL_UP_DIMMED,
  "scroll-down": SCROLL_DOWN,
  "scroll-down-pressed": SCROLL_DOWN_PRESSED,
  "scroll-down-dimmed": SCROLL_DOWN_DIMMED,
  "scroll-thumb": SCROLL_THUMB,
  "scroll-thumb-pressed": SCROLL_THUMB_PRESSED,
  "scroll-track-top": SCROLL_TRACK.slice(0, 2),
  "scroll-track": SCROLL_TRACK.slice(2),
  "scroll-left": transpose(SCROLL_UP),
  "scroll-left-pressed": transpose(SCROLL_UP_PRESSED),
  "scroll-left-dimmed": transpose(SCROLL_UP_DIMMED),
  "scroll-right": transpose(SCROLL_DOWN),
  "scroll-right-pressed": transpose(SCROLL_DOWN_PRESSED),
  "scroll-right-dimmed": transpose(SCROLL_DOWN_DIMMED),
  "scroll-hthumb": transpose(SCROLL_THUMB),
  "scroll-hthumb-pressed": transpose(SCROLL_THUMB_PRESSED),
  "scroll-htrack-left": transpose(SCROLL_TRACK.slice(0, 2)),
  "scroll-htrack": transpose(SCROLL_TRACK.slice(2)),
  popup: POPUP,
  "popup-disabled": POPUP_DISABLED,
  "popup-pressed": POPUP.map((r, y) => r.slice(0, 5) + POPUP_PRESSED[y]!),
  bevel: BEVEL,
  "bevel-selected": BEVEL_SELECTED,
  "menubar-corner-left": MENUBAR_CORNER_LEFT,
  "menubar-corner-right": MENUBAR_CORNER_RIGHT,
  tab: TAB,
  "tab-front": TAB_FRONT,
  balloon: BALLOON,
  "balloon-left-top": BALLOON_LEFT_TOP,
  "balloon-top-left": BALLOON_TOP_LEFT,
  "balloon-top-right": BALLOON_TOP_RIGHT,
  "balloon-right-top": BALLOON_RIGHT_TOP,
  "balloon-right-bottom": BALLOON_RIGHT_BOTTOM,
  "balloon-bottom-right": BALLOON_BOTTOM_RIGHT,
  "balloon-bottom-left": BALLOON_BOTTOM_LEFT,
  "balloon-left-bottom": BALLOON_LEFT_BOTTOM,
  sortdir: SORTDIR,
  "sortdir-reversed": SORTDIR_REVERSED,
  arrows: arrowsSheet("0"),
  "arrows-inactive": arrowsSheet("8"),
  ...RADIO_SPRITES,
  ...DISCLOSURE_SPRITES,
  ...STEPPER_SPRITES,
};
