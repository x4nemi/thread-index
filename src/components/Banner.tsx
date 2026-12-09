// Decorative cross-stitch "chart": a few clusters of × stitches on a grid.
const STITCHES: Array<[number, number, string]> = [
  // [column, row, color]
  [12, 3, "#e9b3a8"], [13, 3, "#e9b3a8"], [12, 4, "#e9b3a8"], [13, 4, "#d9734f"], [14, 4, "#e9b3a8"],
  [11, 5, "#f2efe6"], [12, 5, "#d9734f"], [13, 5, "#d9734f"], [14, 5, "#d9734f"], [15, 5, "#f2efe6"],
  [12, 6, "#f2efe6"], [13, 6, "#d9734f"], [14, 6, "#f2efe6"], [13, 7, "#9fbf8f"], [13, 8, "#9fbf8f"],
  [12, 9, "#9fbf8f"], [14, 9, "#9fbf8f"], [11, 10, "#9fbf8f"], [13, 10, "#9fbf8f"], [15, 10, "#9fbf8f"],
  [21, 4, "#f2d27a"], [22, 4, "#f2d27a"], [23, 4, "#f2d27a"], [20, 5, "#f2d27a"], [21, 5, "#e8a33d"],
  [22, 5, "#e8a33d"], [23, 5, "#f2d27a"], [24, 5, "#f2d27a"], [21, 6, "#f2d27a"], [22, 6, "#e8a33d"],
  [23, 6, "#f2d27a"], [22, 7, "#9fbf8f"], [22, 8, "#9fbf8f"], [21, 9, "#9fbf8f"], [23, 9, "#9fbf8f"],
  [6, 8, "#f2efe6"], [7, 8, "#f2efe6"], [6, 9, "#e9b3a8"], [7, 9, "#f2efe6"], [8, 9, "#f2efe6"],
  [7, 10, "#9fbf8f"], [7, 11, "#9fbf8f"], [17, 11, "#f2efe6"], [18, 11, "#e9b3a8"], [17, 12, "#f2efe6"],
  [26, 9, "#f2efe6"], [27, 9, "#e9b3a8"], [26, 10, "#f2efe6"], [27, 10, "#f2efe6"], [27, 11, "#9fbf8f"],
];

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
        {STITCHES.map(([col, row, color]) => (
          <span key={`${col}-${row}`} className="stitch" style={{ gridColumn: col, gridRow: row, color }}>
            ×
          </span>
        ))}
        <span className="mono-label banner-caption">FIG. 01 / BOTANICAL SAMPLER</span>
      </div>
    </section>
  );
}
