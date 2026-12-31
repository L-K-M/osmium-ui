// Small 16 x 16 status icons for a window header or status line, in
// sprites.ts's palette keys ('.' is transparent). They are drawn in
// code for Osmium UI from the Mac OS 8 Human Interface Guidelines'
// alert icons (the red stop octagon with a raised hand, the yellow
// caution triangle with its exclamation point, and the lavender note
// speech balloon), at the kit's own size and pixel layout. They are
// not copied from or captured from Mac OS 8, and were not measured.

const STATUS_STOP = [
  "....RRRRRRRR....",
  "..RRPPPPPPPPRR..",
  ".RPRRRRRRRRRRMN.",
  "RPRRRRRRRRRRRRMN",
  "RPRRRKkRKkRKkRMN",
  "RPRRRKkRKkRKkRMN",
  "RPRRRKkRKkRKkRMN",
  "RPRRRKKKKKKkKRMN",
  "RPRRRKKKKKkKkRMN",
  "RPRRRKKKKKKKkRMN",
  "RPRRRKKKKKKkRRMN",
  "RPRRRRKKKKKkRRMN",
  "RPRRRRRKKKkRRRMN",
  ".RPRRRRRRKKRRMN.",
  "..RRRRRRRRRRRR..",
  "....RRRRRRRR....",
];

const STATUS_CAUTION = [
  ".......00.......",
  "......0yy0......",
  ".....0fyyk0.....",
  ".....0fyyk0.....",
  "....0fy00yk0....",
  "....0fy00yk0....",
  "...0fyy00yyk0...",
  "...0fyy00yyk0...",
  "...0fyy00yyk0...",
  "..0fyyyyyyyyk0..",
  "..0fyyy00yyyk0..",
  ".0fyyyy00yyyyk0.",
  "0fyyyyyyyyyyyyk0",
  "0fyyyyyyyyyyyyk0",
  "0kkkkkkkkkkkkkk0",
  "0000000000000000",
];

const STATUS_NOTE = [
  "....NNNNNNNN....",
  "..NNffffffffNN..",
  ".NffqqqqqqqqmmN.",
  "NffqqqqqqqqqqmmN",
  "Nfqqqq0qq0qqqqmN",
  "Nfqqqq0qq0qqqqmN",
  "NfqqqqqqqqqqqqmN",
  "Nfqqqq00000qqqmN",
  "Nfqqqqq0q0qqqqmN",
  "Nfqqqqqq0qqqqqmN",
  "NfqqqqqqqqqqqqmN",
  ".NfqqqqqqqqqqmN.",
  "..NNqqqqqqqqNN..",
  "...NNNNqqNNNN...",
  "......NqqN......",
  "......NNNN......",
];

/** Name -> grid, published as --osm-sprite-<name> by spriteCss(). */
export const STATUS_ICON_SPRITES: Record<string, readonly string[]> = {
  "status-stop": STATUS_STOP,
  "status-caution": STATUS_CAUTION,
  "status-note": STATUS_NOTE,
};
