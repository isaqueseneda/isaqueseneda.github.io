// The antenna (Erasmus): NASA's ST5 antenna, whose shape a computer found by trying random bent wires. Hover: the wire bends into one random shape
// after another, joint by joint, and bends back into the real one at the end. The scan (fitting.glb) is one piece, so it is cut just above the steel collar:
// the brass foot and the real wire stay as they are, the other wires are made here. REAL is the scanned wire traced as joints, so a made wire can take its place
// unseen and bend away from there.
import * as THREE from "three";
import { DISTANCE, clamp01, deg, ease, frame, loadModel, random, studioLook } from "../kit.js";
const REAL = [[0.1524, 0.0349, 0.0723], [0.177, 0.1618, 0.1062], [0.5291, 0.3129, 0.0848], [0.0221, 0.7275, -0.2442], [-0.1017, 0.4783, 0.0569], [0.0909, 0.8005, 0.2792], [0.4424, 1.0134, 0.0185], [-0.505, 0.7615, 0.0125]], ROUND = [0, 0.07, 0.115, 0.101, 0.259, 0.105, 0.159, 0]; // its joints in the scan's own measure, and how round each one is
const STUB = [[-0.044, 0.529, 0.005], [0.2274, 0.3517, -0.016], [0.068, 0.17, -0.265]], STUB_ROUND = 0.122; // the loose end at the fourth joint: it folds in against the wire
const JOINTS = 6, EVERY = 0.8, FIRST = 0.1, SNAP = 0.055, CUT = 0.055, LOOP = 4, END = 1.8 + LOOP, V3 = (x, y, z) => new THREE.Vector3(x, y, z); // seconds: a new shape every EVERY, the first after FIRST, one joint every SNAP
function shapes(count, r) { // random bent wires: points above the stem, inside the space the real one takes, never touching themselves
  const rnd = random(5), out = [], gap = (a, b, c, d) => { let m = 9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) m = Math.min(m, a.clone().lerp(b, i / 8).distanceTo(c.clone().lerp(d, j / 8))); return m; };
  for (let tries = 0; out.length < count && tries < 60000; tries++) { const p = [V3(0, 0, 0), V3(0, 0.055, 0)]; let ok = true;
    for (let k = 0; k < JOINTS && ok; k++) { ok = false; for (let q = 0; q < 24 && !ok; q++) { const n = V3((rnd() - 0.5) * 1.02, 0.09 + rnd() * 0.84, (rnd() - 0.5) * 0.6), a = p.at(-1), b = p.at(-2), d = n.distanceTo(a), turn = n.clone().sub(a).angleTo(a.clone().sub(b)) / deg; if (d < 0.24 || d > 0.62 || turn < 42 || turn > 142) continue; ok = p.slice(0, -2).every((_, i) => gap(p[i], p[i + 1], a, n) > r * 3.4); if (ok) p.push(n); } }
    if (!ok) continue; const top = Math.max(...p.map((v) => v.y)), wide = Math.max(...p.map((v) => v.x)) - Math.min(...p.map((v) => v.x)); if (top < 0.72 || wide < 0.6) continue; const last = out.at(-1); if (last && p.reduce((s, v, i) => s + Math.hypot(v.x - last[i].x, v.y - last[i].y), 0) < 2.1) continue; out.push(p); }
  return out;
}
function curve(points, r, round) { // straight pieces with round bends: tight ones, unless round says otherwise
  const path = new THREE.CurvePath(); let from = points[0]; for (let i = 1; i < points.length - 1; i++) { const p = points[i], a = p.clone().sub(points[i - 1]), b = points[i + 1].clone().sub(p), k = Math.min(round?.[i] ?? r * 2.4, a.length() * 0.45, b.length() * 0.45), s = p.clone().addScaledVector(a.normalize(), -k), e = p.clone().addScaledVector(b.normalize(), k); path.add(new THREE.LineCurve3(from, s)); path.add(new THREE.QuadraticBezierCurve3(s, p, e)); from = e; } path.add(new THREE.LineCurve3(from, points.at(-1))); return path;
}
function wire(points, r, round) { // the wire itself, cut flat at the end
  const N = 260, pos = [], nor = [], idx = [], M = 18, pts = curve(points, r, round).getSpacedPoints(N); let n = V3(1, 0, 0); pts.forEach((p, i) => { const t = (pts[i + 1] || p).clone().sub(pts[i - 1] || p).normalize(); n.sub(t.clone().multiplyScalar(n.dot(t))).normalize(); const b = V3().crossVectors(t, n); for (let j = 0; j <= M; j++) { const a = (j / M) * Math.PI * 2, d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); pos.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); nor.push(d.x, d.y, d.z); if (i < N && j < M) { const q = i * (M + 1) + j; idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } } if (i === N) { const c = pos.length / 3; pos.push(p.x, p.y, p.z); nor.push(t.x, t.y, t.z); for (let j = 0; j <= M; j++) { const q = i * (M + 1) + j; pos.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); nor.push(t.x, t.y, t.z); if (j < M) idx.push(c, c + 1 + j, c + 2 + j); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), model = await loadModel(base + "images/3d/lab/fitting.glb"), f = frame(scene, model, { foot: 0.32 }); let scan; model.traverse((n) => { if (n.isMesh) scan = n; });
  const geo = scan.geometry, P = geo.attributes.position, I = geo.index.array, low = [], high = []; for (let i = 0; i < I.length; i += 3) (P.getY(I[i]) + P.getY(I[i + 1]) + P.getY(I[i + 2]) > CUT * 3 ? high : low).push(I[i], I[i + 1], I[i + 2]);
  const real = scan.clone(); real.geometry = geo.clone(); real.geometry.setIndex(high); scan.geometry = geo.clone(); scan.geometry.setIndex(low); scan.parent.add(real);
  const ring = []; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - CUT) < 0.012 && Math.hypot(P.getX(i), P.getZ(i)) < 0.2) ring.push([P.getX(i), P.getZ(i)]); const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length, r = Math.min(0.0214, ring.reduce((s, p) => s + Math.hypot(p[0] - x, p[1] - z), 0) / ring.length); // where the wire leaves the collar, and how thick it is
  const hold = new THREE.Group(), made = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({ color: "#8b8b88", metalness: 1, roughness: 0.38, envMapIntensity: 0.95 })); hold.position.set(x, CUT - 0.02, z); hold.add(made); scan.parent.add(hold); made.visible = false;
  const own = (p) => V3(p[0] - x, p[1] - CUT + 0.02, p[2] - z), REST = { p: REAL.map(own), round: ROUND }; REST.p[0].set(0, 0, 0);
  const tight = Array(REAL.length).fill(r * 2.4), ALL = shapes(LOOP / EVERY, 0.0225).map((p) => ({ p, round: tight })), ready = ALL.map((a) => wire(a.p, r)), SHUT = JOINTS * SNAP;
  // the loose end, and where it goes: along the wire from the same joint on, so it disappears into it
  const loose = curve(STUB.map(own), r, [0, STUB_ROUND, 0]), bits = loose.getSpacedPoints(9), run = curve(REST.p, r, ROUND).getSpacedPoints(400), long = curve(REST.p, r, ROUND).getLength(), near = run.reduce((b, p, i) => (p.distanceTo(bits[0]) < run[b].distanceTo(bits[0]) ? i : b), 0), along = bits.map((_, i) => run[near + Math.round((i / 9) * loose.getLength() / long * 400)]);
  const stub = new THREE.Mesh(new THREE.BufferGeometry(), made.material); hold.add(stub); stub.visible = false; let key = "real", between = null;
  const bend = (A, B, t) => { const k = Math.floor(t / SNAP), q = ease(clamp01((t - k * SNAP) / 0.034)), at = (n) => (n < 2 + k ? 1 : n === 2 + k ? q : 0); return { p: B.p.map((b, n) => A.p[n].clone().lerp(b, at(n || 1) || (n === 1 && !k ? q : 0))), round: B.round.map((b, n) => A.round[n] + (b - A.round[n]) * (n === 1 && !k ? q : at(n))) }; }; // from the stem up, each joint in two frames
  const show = (k, make, out = 0) => { if (key === k) return; key = k; real.visible = k === "real"; made.visible = !real.visible; between?.dispose(); between = null; if (make) { made.geometry = make(); if (!ready.includes(made.geometry)) between = made.geometry; } stub.visible = out > 0 && made.visible; if (stub.visible) { stub.geometry.dispose(); stub.geometry = wire(bits.map((p, i) => along[i].clone().lerp(p, out)), r); } }; // out: how far the loose end sticks out
  const when = (T) => { const step = Math.max(0, Math.floor((T - FIRST) / EVERY)); return { step, i: step % ALL.length, t: T - FIRST - step * EVERY }; }; // step: how many shapes so far; t: how long this one has been going
  const pose = (T) => { const { step, i, t } = when(T), B = ALL[i]; return t < 0 ? REST : t >= SHUT ? B : bend(step ? ALL[(i + ALL.length - 1) % ALL.length] : REST, B, t); }; let left = null;
  return { scene, loop: LOOP, elevation: 8 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.0514, x: -0.0003, y: 0.0136 },
    pose(s) {
      const wrap = (T) => (T > END ? 1.8 + ((T - 1.8) % LOOP) : T), open = !s.free || (s.h > 0 && s.vh > -1e-3); let T = s.free ? wrap(s.on) : s.time, back = -1, shake = 0; // back: how long it has been bending back
      if (s.free) { if (open) left = { on: s.on, T }; else if (left && s.on > 0) { back = s.on - left.on; T = left.T; } else T = 0; } else if (T >= END) { back = T - END; T = END; }
      if (T <= FIRST || back >= SHUT + SNAP) show("real");
      else if (back >= 0) show("back" + back.toFixed(3), () => { const B = bend(pose(T), REST, Math.min(back, SHUT)); return wire(B.p, r, B.round); }, ease((back - SHUT) / SNAP));
      else { const { step, i, t } = when(T), e = t - SHUT; if (e >= 0) show("shape" + i, () => ready[i]); else show([step ? i : "first", t.toFixed(3)].join(), () => { const B = pose(T); return wire(B.p, r, B.round); }, step ? 0 : 1 - ease(t / SNAP));
        if (e > 0) shake = Math.exp(-e * 16) * Math.sin(e * 95) * 0.022; }
      hold.rotation.z = shake; f.set(s);
    } };
}
