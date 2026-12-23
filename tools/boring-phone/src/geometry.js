// Small modelling helpers. All sizes are millimetres; x right, y up, z towards the viewer (cover side).
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const merge = mergeGeometries;

/* Rounded rectangle, counter-clockwise, shrunk by `inset`. `notch` cuts a rectangle out of the top edge (the hinge bay). */
export function outline(w, h, r, inset = 0, notch = null, seg = 14) {
  const x = w / 2 - inset, y = h / 2 - inset, q = Math.max(r - inset, 0.4), p = [];
  const arc = (cx, cy, a0) => {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      p.push(new THREE.Vector2(cx + q * Math.cos(a), cy + q * Math.sin(a)));
    }
  };
  const mid = (ax, ay, bx, by, n) => { for (let i = 1; i < n; i++) p.push(new THREE.Vector2(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)); };
  arc(x - q, y - q, 0);
  if (notch) {
    const nx = Math.min(notch.x + inset * 0.12, x - q - 0.05), ny = notch.y - inset * 0.12;
    p.push(new THREE.Vector2(nx, y), new THREE.Vector2(nx, ny), new THREE.Vector2(-nx, ny), new THREE.Vector2(-nx, y));
  }
  arc(-x + q, y - q, Math.PI / 2);
  mid(-x, y - q, -x, -y + q, 24);
  arc(-x + q, -y + q, Math.PI);
  arc(x - q, -y + q, Math.PI * 1.5);
  mid(x, -y + q, x, y - q, 24);
  return p;
}

/* Edge curve: height gained at distance d in from the outline (superellipse a x b). */
export const edge = (a, b, n) => (d) => (d >= a ? b : b * Math.pow(1 - Math.pow(1 - Math.max(d, 0) / a, n), 1 / n));

/* Closed body lofted through rings [{inset, z}], back to front. Groups: 0 = rim, 1 = front cap, 2 = back cap. */
export function loft(rings, ringFn, warp, crease = 0.75) {
  const pos = [], idx = [], groups = [];
  const loops = rings.map((r) => ringFn(r.inset));
  const n = loops[0].length;
  loops.forEach((lp, k) => lp.forEach((p) => { const v = new THREE.Vector3(p.x, p.y, rings[k].z); if (warp) warp(v); pos.push(v.x, v.y, v.z); }));
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = k * n + i, b = k * n + j, c = a + n, d = b + n;
      idx.push(a, b, d, a, d, c);
    }
  groups.push([0, idx.length, 0]);
  const cap = (k, flip, g) => {
    const start = idx.length;
    THREE.ShapeUtils.triangulateShape(loops[k], []).forEach(([a, b, c]) => (flip ? idx.push(k * n + a, k * n + c, k * n + b) : idx.push(k * n + a, k * n + b, k * n + c)));
    groups.push([start, idx.length - start, g]);
  };
  cap(rings.length - 1, false, 1);
  cap(0, true, 2);
  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo = toCreasedNormals(geo, crease);
  geo.clearGroups();
  groups.forEach((g) => geo.addGroup(...g));
  const P = geo.attributes.position, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) / 12 + P.getZ(i) / 12; uv[i * 2 + 1] = P.getY(i) / 12; }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

/* Rings for a body from zBack to zFront with a different edge curve on each side. */
export function bodyRings(zBack, zFront, back, front, steps = 12) {
  const out = [], t = (i) => 1 - Math.cos((i / steps) * (Math.PI / 2));
  for (let i = steps; i >= 0; i--) { const d = back.a * t(i); out.push({ inset: d, z: zBack + back.b - edge(back.a, back.b, back.n)(d) }); }
  for (let i = 0; i <= steps; i++) { const d = front.a * t(i); out.push({ inset: d, z: zFront - front.b + edge(front.a, front.b, front.n)(d) }); }
  return out;
}

/* Slab with a rounded outline and a small bevel, front face at z1. UV 0..1 across the outline. */
export function slab(w, h, r, z0, z1, bevel = 0.12, cx = 0, cy = 0) {
  const b = Math.min(bevel, (z1 - z0) / 2);
  const g = loft([{ inset: b, z: z0 }, { inset: 0, z: z0 + b }, { inset: 0, z: z1 - b }, { inset: b * 0.3, z: z1 - b * 0.3 }, { inset: b, z: z1 }], (i) => outline(w, h, r, i, null, 10), null, 0.5);
  const P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / w + 0.5, P.getY(i) / h + 0.5);
  g.translate(cx, cy, 0);
  g.clearGroups();
  return g;
}

export function poly(points, z0, z1, bevel = 0) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  g.translate(0, 0, z0);
  return g;
}

/* Flat line of width t along a rounded rectangle (engraved seams). surf(x, y) gives the height it lies on. */
export function seam(w, h, r, t, surf, cx = 0, cy = 0) {
  const a = outline(w, h, r, 0, null, 12), b = outline(w, h, r, t, null, 12), pos = [], idx = [], n = a.length;
  a.forEach((p, i) => { const q = b[i]; [p, q].forEach((v) => pos.push(v.x + cx, v.y + cy, surf(v.x + cx, v.y + cy))); const j = (i + 1) % n; idx.push(i * 2, j * 2, j * 2 + 1, i * 2, j * 2 + 1, i * 2 + 1); });
  return flat(pos, idx);
}
function flat(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/* Lines that lie on a curved surface: segments [x1, y1, x2, y2], width t. depth > 0 also gives them a wall going inwards (ribs). */
export function lines(segs, t, surf, depth = 0, dir = -1) {
  const pos = [], idx = [];
  const quad = (a, b, c, d) => { const o = pos.length / 3; pos.push(...a, ...b, ...c, ...d); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  segs.forEach(([x1, y1, x2, y2]) => {
    const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(L / 1.2)), nx = (-(y2 - y1) / L) * t * 0.5, ny = ((x2 - x1) / L) * t * 0.5;
    for (let i = 0; i < n; i++) {
      const P = (k) => [x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n];
      const [ax, ay] = P(i), [bx, by] = P(i + 1), za = surf(ax, ay), zb = surf(bx, by);
      quad([ax + nx, ay + ny, za], [ax - nx, ay - ny, za], [bx - nx, by - ny, zb], [bx + nx, by + ny, zb]);
      if (depth) [1, -1].forEach((s) => quad([ax + s * nx, ay + s * ny, za], [bx + s * nx, by + s * ny, zb], [bx + s * nx, by + s * ny, zb + dir * depth], [ax + s * nx, ay + s * ny, za + dir * depth]));
    }
  });
  return flat(pos, idx);
}

/* Distance from the outline of a centred rounded rectangle, positive inside. */
export const insetAt = (w, h, r) => (x, y) => {
  const qx = Math.abs(x) - (w / 2 - r), qy = Math.abs(y) - (h / 2 - r);
  return r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
};
