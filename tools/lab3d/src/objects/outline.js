// Shared outline for every rounded thing in the v4 film (phone band, glass, display, floating card, its shadow).
// One function, so a body, its face, its border and its shadow can never disagree about the corner.
//
// contOutline(w, h, r, smoothing) returns a closed, counter-clockwise (y-up) list of [x, y] points for a
// rectangle centred on the origin with Apple-style continuous ("squircle") corners: a circular arc in the
// middle of each corner, eased into the straight edges with two cubic curves (the corner-smoothing scheme
// used by Figma and iOS; smoothing 0 = plain circular corner, 0.6 = iOS look).

const rad = (d) => (d * Math.PI) / 180;

function cornerParams(r, s, budget) {
  // budget: the longest distance the corner may take along each edge (half the shorter side)
  let p = (1 + s) * r;
  if (p > budget) { s = Math.max(0, budget / r - 1); p = Math.min(budget, (1 + s) * r); }
  const arcMeasure = 90 * (1 - s);
  const arcLen = Math.sin(rad(arcMeasure / 2)) * r * Math.SQRT2;
  const alpha = (90 - arcMeasure) / 2;
  const p3p4 = r * Math.tan(rad(alpha / 2));
  const beta = 45 * s;
  const c = p3p4 * Math.cos(rad(beta));
  const d = c * Math.tan(rad(beta));
  const b = (p - arcLen - c - d) / 3;
  const a = 2 * b;
  return { a, b, c, d, p, r, arcMeasure };
}

const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

// Top-right corner in a frame where the corner is the origin, the top edge is y = 0 and the right edge
// is x = 0 (inside is x < 0, y < 0). Runs from the top edge to the right edge (clockwise).
function cornerCurve(r, s, budget, n) {
  const { a, b, c, d, p, arcMeasure } = cornerParams(r, s, budget);
  const pts = [];
  // svg-style (y down) helpers, flipped to y-up on output
  const S = [-p, 0];
  const E1 = [S[0] + a + b + c, d];
  const nb = Math.max(2, Math.round(n * 0.3)), na = Math.max(2, Math.round(n * 0.4));
  for (let i = 0; i < nb; i++) {
    const q = bez(S, [S[0] + a, 0], [S[0] + a + b, 0], E1, i / nb);
    pts.push([q[0], -q[1]]);
  }
  // arc on the circle centred at (-r, r) (svg), from 45 + m/2 down to 45 - m/2 degrees
  const t1 = 45 + arcMeasure / 2, t2 = 45 - arcMeasure / 2;
  for (let i = 0; i < na; i++) {
    const th = rad(t1 + (t2 - t1) * (i / na));
    pts.push([-r + r * Math.cos(th), -(r - r * Math.sin(th))]);
  }
  const E2 = [-r + r * Math.cos(rad(t2)), r - r * Math.sin(rad(t2))];
  const E3 = [E2[0] + d, E2[1] + a + b + c];
  for (let i = 0; i <= nb; i++) {
    const q = bez(E2, [E2[0] + d, E2[1] + c], [E2[0] + d, E2[1] + b + c], E3, i / nb);
    pts.push([q[0], -q[1]]);
  }
  return pts; // from (-p, 0) to (0, -p)
}

/**
 * Closed counter-clockwise outline (y-up, centred) with continuous corners.
 * @param {number} w width  @param {number} h height  @param {number} r corner radius
 * @param {number} [smoothing=0.6] 0 = circular corner, 0.6 = iOS continuous corner
 * @param {number} [n=40] points per corner
 * @returns {Array<[number, number]>}
 */
export function contOutline(w, h, r, smoothing = 0.6, n = 40) {
  const budget = Math.min(w, h) / 2;
  const cc = cornerCurve(r, smoothing, budget, n);
  const hw = w / 2, hh = h / 2;
  const out = [];
  // top-right: right edge -> top edge
  for (let i = cc.length - 1; i >= 0; i--) out.push([hw + cc[i][0], hh + cc[i][1]]);
  // top-left: top edge -> left edge (mirror x)
  for (let i = 0; i < cc.length; i++) out.push([-hw - cc[i][0], hh + cc[i][1]]);
  // bottom-left: left edge -> bottom edge (mirror x and y)
  for (let i = cc.length - 1; i >= 0; i--) out.push([-hw - cc[i][0], -hh - cc[i][1]]);
  // bottom-right: bottom edge -> right edge (mirror y)
  for (let i = 0; i < cc.length; i++) out.push([hw + cc[i][0], -hh - cc[i][1]]);
  // drop duplicate neighbours (corner joins on edges of length zero)
  return out.filter((q, i) => { const o = out[(i + out.length - 1) % out.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-9; });
}

/** THREE.Shape for contOutline (pass the THREE namespace in). */
export function contShape(THREE, w, h, r, smoothing = 0.6, n = 40) {
  const pts = contOutline(w, h, r, smoothing, n);
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

/** Flat mesh geometry for the outline with UVs 0..1 across the bounding box (for screen and card faces). */
export function contPlane(THREE, w, h, r, smoothing = 0.6, n = 40) {
  const g = new THREE.ShapeGeometry(contShape(THREE, w, h, r, smoothing, n), 1);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return g;
}

/**
 * Trace the same outline on a 2D canvas (y-down), for borders and shadows painted in textures.
 * (x, y) is the top-left of the box in canvas pixels.
 */
export function contPath2D(ctx, x, y, w, h, r, smoothing = 0.6, n = 40) {
  const pts = contOutline(w, h, r, smoothing, n);
  ctx.beginPath();
  pts.forEach(([px, py], i) => { const X = x + w / 2 + px, Y = y + h / 2 - py; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); });
  ctx.closePath();
}
