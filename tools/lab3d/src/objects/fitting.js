// The antenna (Erasmus): NASA's ST5 antenna, whose shape a computer found by trying random bent wires. Hover: the wire snaps into one random shape
// after another, joint by joint, and goes back to the real one at the end. The scan (fitting.glb) is one piece, so it is cut just above the steel collar:
// the brass foot and the real wire stay as they are, the other wires are made here.
import * as THREE from "three";
import { DISTANCE, clamp01, deg, ease, frame, loadModel, random, studioLook } from "../kit.js";
const JOINTS = 6, EVERY = 0.8, FIRST = 0.1, SNAP = 0.055, CUT = 0.055, LOOP = 4, END = 1.8 + LOOP, V3 = (x, y, z) => new THREE.Vector3(x, y, z); // seconds: a new shape every EVERY, the first after FIRST, one joint every SNAP
function shapes(count, r) { // random bent wires: points above the stem, inside the space the real one takes, never touching themselves
  const rnd = random(5), out = [], gap = (a, b, c, d) => { let m = 9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) m = Math.min(m, a.clone().lerp(b, i / 8).distanceTo(c.clone().lerp(d, j / 8))); return m; };
  for (let tries = 0; out.length < count && tries < 60000; tries++) { const p = [V3(0, 0, 0), V3(0, 0.055, 0)]; let ok = true;
    for (let k = 0; k < JOINTS && ok; k++) { ok = false; for (let q = 0; q < 24 && !ok; q++) { const n = V3((rnd() - 0.5) * 1.02, 0.09 + rnd() * 0.84, (rnd() - 0.5) * 0.6), a = p.at(-1), b = p.at(-2), d = n.distanceTo(a), turn = n.clone().sub(a).angleTo(a.clone().sub(b)) / deg; if (d < 0.24 || d > 0.62 || turn < 42 || turn > 142) continue; ok = p.slice(0, -2).every((_, i) => gap(p[i], p[i + 1], a, n) > r * 3.4); if (ok) p.push(n); } }
    if (!ok) continue; const top = Math.max(...p.map((v) => v.y)), wide = Math.max(...p.map((v) => v.x)) - Math.min(...p.map((v) => v.x)); if (top < 0.72 || wide < 0.6) continue; const last = out.at(-1); if (last && p.reduce((s, v, i) => s + Math.hypot(v.x - last[i].x, v.y - last[i].y), 0) < 2.1) continue; out.push(p); }
  return out;
}
function wire(points, r) { // straight pieces with tight round bends, cut flat at the end
  const path = new THREE.CurvePath(), R = r * 2.4; let from = points[0]; for (let i = 1; i < points.length - 1; i++) { const p = points[i], a = p.clone().sub(points[i - 1]), b = points[i + 1].clone().sub(p), k = Math.min(R, a.length() * 0.45, b.length() * 0.45), s = p.clone().addScaledVector(a.normalize(), -k), e = p.clone().addScaledVector(b.normalize(), k); path.add(new THREE.LineCurve3(from, s)); path.add(new THREE.QuadraticBezierCurve3(s, p, e)); from = e; } path.add(new THREE.LineCurve3(from, points.at(-1)));
  const N = 260, pos = [], nor = [], idx = [], M = 18, pts = path.getSpacedPoints(N); let n = V3(1, 0, 0); pts.forEach((p, i) => { const t = (pts[i + 1] || p).clone().sub(pts[i - 1] || p).normalize(); n.sub(t.clone().multiplyScalar(n.dot(t))).normalize(); const b = V3().crossVectors(t, n); for (let j = 0; j <= M; j++) { const a = (j / M) * Math.PI * 2, d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); pos.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); nor.push(d.x, d.y, d.z); if (i < N && j < M) { const q = i * (M + 1) + j; idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } } if (i === N) { const c = pos.length / 3; pos.push(p.x, p.y, p.z); nor.push(t.x, t.y, t.z); for (let j = 0; j <= M; j++) { const q = i * (M + 1) + j; pos.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); nor.push(t.x, t.y, t.z); if (j < M) idx.push(c, c + 1 + j, c + 2 + j); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), model = await loadModel(base + "images/3d/lab/fitting.glb"), f = frame(scene, model, { foot: 0.32 }); let scan; model.traverse((n) => { if (n.isMesh) scan = n; });
  const geo = scan.geometry, P = geo.attributes.position, I = geo.index.array, low = [], high = []; for (let i = 0; i < I.length; i += 3) (P.getY(I[i]) + P.getY(I[i + 1]) + P.getY(I[i + 2]) > CUT * 3 ? high : low).push(I[i], I[i + 1], I[i + 2]);
  const real = scan.clone(); real.geometry = geo.clone(); real.geometry.setIndex(high); scan.geometry = geo.clone(); scan.geometry.setIndex(low); scan.parent.add(real);
  const ring = []; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - CUT) < 0.012 && Math.hypot(P.getX(i), P.getZ(i)) < 0.2) ring.push([P.getX(i), P.getZ(i)]); const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length, r = Math.min(0.0225, ring.reduce((s, p) => s + Math.hypot(p[0] - x, p[1] - z), 0) / ring.length); // where the wire leaves the collar, and how thick it is
  const hold = new THREE.Group(), made = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: "#8f9194", metalness: 1, roughness: 0.36, envMapIntensity: 0.95 })); hold.position.set(x, CUT - 0.02, z); hold.add(made); scan.parent.add(hold); made.visible = false;
  const ALL = shapes(LOOP / EVERY, r), ready = ALL.map((p) => wire(p, r)); let key = "real", between = null;
  const show = (k, make) => { if (key === k) return; key = k; real.visible = k === "real"; made.visible = !real.visible; between?.dispose(); between = null; if (make) { made.geometry = make(); if (!ready.includes(made.geometry)) between = made.geometry; } };
  return { scene, loop: LOOP, elevation: 8 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.0514, x: -0.0003, y: 0.0136 },
    pose(s) {
      let T = s.free ? (s.h > 0 && s.vh > -1e-3 ? s.on : 0) : s.time; if (s.free && T > END) T = 1.8 + ((T - 1.8) % LOOP); const step = Math.floor((T - FIRST) / EVERY), t = T - FIRST - step * EVERY, i = step % ALL.length; let shake = 0; // step: how many shapes so far; t: how long this one has been going
      if (T < 1e-3 || step < 0 || (!s.free && T >= END)) show("real");
      else { const A = ALL[(i + ALL.length - 1) % ALL.length], B = ALL[i], k = Math.floor(t / SNAP), q = ease(clamp01((t - k * SNAP) / 0.034)), e = t - JOINTS * SNAP; // from the stem up, each joint in two frames
        if (step === 0 && t < 0.05) show("real"); else if (step === 0 || k >= JOINTS) show("shape" + i, () => ready[i]); else show([i, k, q.toFixed(2)].join(), () => wire(B.map((b, n) => (n < 2 + k ? b : n === 2 + k ? A[n].clone().lerp(b, q) : A[n])), r));
        if (e > 0) shake = Math.exp(-e * 16) * Math.sin(e * 95) * 0.022; }
      hold.rotation.z = shake; f.set(s);
    } };
}
