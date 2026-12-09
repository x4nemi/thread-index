// Decorative cross-stitch chart from the Figma "Cross-stitch banner" (Botanical cross-stitch chart).
// Drawn as SVG in a 606 × 282 frame, with a 10px grid; each stitch is an × centered on a grid crossing.

/** Thread colors used by the chart, keyed by the letter used in CHART. */
const THREADS: Record<string, string> = {
  a: "#7d977c", // sage
  b: "#e3a991", // peach
  c: "#8fa98a", // light sage
  d: "#d7b174", // gold
  e: "#c8b688", // straw
  f: "#c8886c", // terracotta
  g: "#aab698", // pale sage
  h: "#e4c98c", // light gold
  i: "#af6a60", // brick
  j: "#eac3b5", // blush
  k: "#b47e7c", // rose
  l: "#fae4ac", // cream highlight
};

/**
 * The chart, one string per grid row and one character per grid column ("." = no stitch).
 * Row 0 / column 0 here sit at grid crossing (CHART_COL, CHART_ROW) of the frame.
 */
const CHART = [
  ".........i",
  ".........bb..bf",
  ".........bbbbff...e........f",
  ".........ibbffb..eee.......dd...eeee",
  "......ibbbiddbb...e........dd.hd",
  "......ibbbdldfffb.......fddfdhhd",
  "........iibddfffb........dddldd",
  "........ibbfff...........fdddhhh",
  ".e......bbbbffa..........dddhdhh",
  "eee.....ii..ffaa.........fadhd....e",
  ".e...........bag.....b....a.hd....e",
  "...............ca..k.bbbb.a......eee",
  "................c..bbkkjbaa.......e",
  "................aa..kddjgc..ga",
  "....e......gca...acbbjjjj.cga",
  "....e.......acg..cg..bjaacga...c",
  "...eee.ca....gaccg...aba.ga..gcc",
  "....e..agc.....cgaa..aacg...gcc.....e",
  ".........acg...gc.a.cacg...acc.....eee",
  "...........aa..ccagcac...aa.........e",
  "............aa..agcaaa.aa",
  ".............aa...aca",
  "...................aa",
];

const FRAME_W = 606;
const FRAME_H = 282;
const PITCH = 10;
const CHART_COL = 14;
const CHART_ROW = 3;
/** Grid lines are 1px wide; their centers (and the stitch centers) sit at these offsets. */
const GRID_X = 0.5;
const GRID_Y = 1.3;
/** Half the width of one × (each arm runs corner to corner of a PITCH × PITCH cell, inset). */
const ARM = 3.2;

const STITCHES = CHART.flatMap((row, r) =>
  [...row].flatMap((key, c) =>
    THREADS[key]
      ? [{ x: (CHART_COL + c) * PITCH + GRID_X, y: (CHART_ROW + r) * PITCH + GRID_Y, color: THREADS[key] }]
      : [],
  ),
);

export function Banner() {
  return (
    <section className="banner" aria-labelledby="banner-title">
      <div className="banner-copy">
        <p className="mono-label banner-kicker">THE EMBROIDERY FLOSS CONVERTER</p>
        <h1 id="banner-title" className="banner-title">
          Find your
          <br />
          <em>thread match.</em>
        </h1>
        <p className="banner-intro">Compare DMC and Anchor shades and find a substitute by thread number.</p>
      </div>
      <div className="banner-chart" aria-hidden="true">
        <svg
          className="banner-stitches"
          viewBox={`0 0 ${FRAME_W} ${FRAME_H}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern
              id="banner-grid"
              width={PITCH}
              height={PITCH}
              x={GRID_X - 0.5}
              y={GRID_Y - 0.5}
              patternUnits="userSpaceOnUse"
            >
              <path d={`M0 0.5H${PITCH}M0.5 0V${PITCH}`} stroke="rgb(255 255 255 / 0.09)" strokeWidth={1} />
            </pattern>
          </defs>
          {/* Extends past the frame so the grid fills the panel at any aspect ratio. */}
          <rect x={-FRAME_W} y={-FRAME_H} width={FRAME_W * 3} height={FRAME_H * 3} fill="url(#banner-grid)" />
          <g strokeWidth={1.6} strokeLinecap="round" fill="none">
            {STITCHES.map(({ x, y, color }) => (
              <path
                key={`${x}-${y}`}
                d={`M${x - ARM} ${y - ARM}l${ARM * 2} ${ARM * 2}M${x + ARM} ${y - ARM}l${-ARM * 2} ${ARM * 2}`}
                stroke={color}
              />
            ))}
          </g>
        </svg>
        <span className="banner-corner is-tl" />
        <span className="banner-corner is-tr" />
        <span className="banner-corner is-bl" />
        <span className="banner-corner is-br" />
        <span className="mono-label banner-caption">{"FIG. 01  /  BOTANICAL SAMPLER"}</span>
      </div>
    </section>
  );
}
