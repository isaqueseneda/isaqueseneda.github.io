// ShieldFont: a frosted sheet with the text people read, over the dark card with what AI reads (the panels of the Awwwards Blender scene).
// Hover: the sheet peels back into the exact bend of the film's thumbnail (images/shieldfont-thumb.jpg). The curl is the one of the Blender
// scene: everything past a fold line rolls round a cylinder. Camera, fold, radius and angle were fitted to points measured on that picture.
import * as THREE from "three";
import { DISTANCE, deg, frame, lerp, loadImage, paint, part, studioLook } from "../kit.js";
const W = 0.5, H = 0.4, CORNER = 0.014, THICK = 0.0016, YAW = 29;
const BEND = { fold: 0.1103, angle: 0.328, R: 0.1073, theta: 1.4566 }, EYE = [0.4225, -0.0462, 0.6021], LOOK = [0.0122, 0.1767, 0], FOCAL = 3.2699; // in the card's own metres; FOCAL: per half width of the 1600 px picture
const REST = [0.115, 0.07, -0.085], OPEN = [0.0059, 0.0462, -0.1769]; // where the card stands, seen from the sheet
function grid(nx, ny) { // flat points of a panel with round corners
  const pts = [], cx = W / 2 - CORNER, cy = H / 2 - CORNER; const at = (i, n, size) => { const c = 8, half = size / 2 - CORNER; return i <= c ? -size / 2 + (CORNER * i) / c : i >= n - c ? size / 2 - (CORNER * (n - i)) / c : -half + (2 * half * (i - c)) / (n - 2 * c); }; // finer in the corners
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let x = at(i, nx, W), y = at(j, ny, H); const ax = Math.abs(x), ay = Math.abs(y); if (ax > cx && ay > cy) { const dx = ax - cx, dy = ay - cy, k = Math.max(dx, dy) / Math.hypot(dx, dy); x = Math.sign(x) * (cx + dx * k); y = Math.sign(y) * (cy + dy * k); } pts.push([x, y]); }
  const rim = []; for (let i = 0; i < nx; i++) rim.push(i); for (let j = 0; j < ny; j++) rim.push(j * (nx + 1) + nx); for (let i = nx; i > 0; i--) rim.push(ny * (nx + 1) + i); for (let j = ny; j > 0; j--) rim.push(j * (nx + 1)); return { pts, rim, nx, ny };
}
function panel(to, nx, ny, thick, front, back, edge) { // front, back and edge of a thin sheet that can bend
  const { pts, rim } = grid(nx, ny), n = pts.length, uv = new Float32Array(n * 2), idx = [], bidx = [], side = (index, count) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setIndex(index); return g; };
  pts.forEach(([x, y], i) => { uv[i * 2] = x / W + 0.5; uv[i * 2 + 1] = y / H + 0.5; }); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = b + nx + 1, d = a + nx + 1; idx.push(a, b, c, a, c, d); bidx.push(a, c, b, a, d, c); }
  const A = side(idx, n), B = side(bidx, n), m = rim.length, ridx = []; for (let i = 0; i < m; i++) { const a = i * 2, b = ((i + 1) % m) * 2; ridx.push(a, a + 1, b, b, a + 1, b + 1); } const E = side(ridx, m * 2); for (const g of [A, B]) g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const meshes = [[A, front], [B, back], [E, edge]].map(([g, mat]) => { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; to.add(o); return o; });
  const bend = (k) => { // k 0: flat, 1: the full bend
    const ca = Math.cos(BEND.angle), sa = Math.sin(BEND.angle), th = BEND.theta * k, R = k > 1e-3 ? BEND.R : 1, L = R * th, pa = A.attributes.position.array, na = A.attributes.normal.array, pb = B.attributes.position.array, nb = B.attributes.normal.array;
    pts.forEach(([x, y], i) => { const s = x * ca + y * sa - BEND.fold; let q = x, w = y, z = 0, t = 0; if (s > 0 && k > 1e-3) { t = Math.min(s / R, th); const r = Math.max(0, s - L), out = R * Math.sin(t) + r * Math.cos(th) - s; q += out * ca; w += out * sa; z = R * (1 - Math.cos(t)) + r * Math.sin(th); } const nx = -Math.sin(t) * ca, ny = -Math.sin(t) * sa, nz = Math.cos(t); na.set([nx, ny, nz], i * 3); nb.set([-nx, -ny, -nz], i * 3); pa.set([q, w, z], i * 3); pb.set([q - nx * thick, w - ny * thick, z - nz * thick], i * 3); });
    const pe = E.attributes.position.array; rim.forEach((r, i) => { pe.set(pa.subarray(r * 3, r * 3 + 3), i * 6); pe.set(pb.subarray(r * 3, r * 3 + 3), i * 6 + 3); }); E.computeVertexNormals(); for (const g of [A, B, E]) { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
  }; bend(0); return { bend, meshes };
}
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env, { studio: { room: 2.2, floor: 2 } }), envMap = scene.environment, g = new THREE.Group(), card = new THREE.Group(), sheet = new THREE.Group(); g.add(card, sheet);
  const [bi, ii] = await Promise.all(["shieldfont-back", "shieldfont-ink"].map((n) => loadImage(`${base}images/3d/lab/${n}.webp`))), phys = (o) => new THREE.MeshPhysicalMaterial({ envMap, envMapIntensity: 0.5, ...o }), P = 2000, Q = 1600;
  const mask = (() => { const c = document.createElement("canvas"); c.width = P; c.height = Q; const x = c.getContext("2d"); x.drawImage(ii, 0, 0, P, Q); const d = x.getImageData(0, 0, P, Q); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 0; } x.putImageData(d, 0, 0); return c; })();
  const inked = (paper, ink, k, srgb = true) => { const t = paint(P, Q, (x) => { x.fillStyle = ink; x.fillRect(0, 0, P, Q); x.globalCompositeOperation = "destination-in"; x.globalAlpha = k; x.drawImage(mask, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "destination-over"; x.fillStyle = paper; x.fillRect(0, 0, P, Q); }, srgb); t.anisotropy = 16; return t; };
  const glass = { roughness: 0.42, transmission: 0.62, thickness: 0, ior: 1.25, specularIntensity: 0.5, transmissionMap: inked("#fff", "#000", 1, false) }, front = phys({ ...glass, map: inked("#f4f4f1", "#4a4a48", 1) }), back = phys({ ...glass, map: inked("#f4f4f1", "#9d9d99", 0.75) }), edge = phys({ color: "#8d8d8a", roughness: 0.4 });
  const S = panel(sheet, 130, 60, THICK, front, back, edge); const dark = paint(P, Q, (x) => { x.drawImage(bi, 0, 0, P, Q); const t = x.createLinearGradient(P, 0, P * 0.55, Q); t.addColorStop(0, "#2a2a2a"); t.addColorStop(0.5, "#181818"); t.addColorStop(1, "#0a0a0a"); x.globalCompositeOperation = "screen"; x.fillStyle = t; x.fillRect(0, 0, P, Q); }); // lighter towards the top right, as in the film
  dark.anisotropy = 16;
  // the card: from behind it is smoked glass, its text showing through
  const C = panel(card, 40, 32, 0.0035, phys({ map: dark, color: new THREE.Color(1.9, 1.9, 1.9), roughness: 0.5, envMapIntensity: 0.5 }), phys({ map: dark, roughness: 0.35, transparent: true, opacity: 0.6, envMapIntensity: 0.4 }), phys({ color: "#3a3a3a", roughness: 0.35 })); card.position.set(...REST);
  look.key.intensity = 0.5; look.key.color.set("#ffffff"); scene.children.filter((n) => n.isDirectionalLight && n !== look.key).forEach((n) => { n.intensity = 0.5; n.color.set("#ffffff"); }); const sun = new THREE.DirectionalLight("#ffffff", 1.75); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 0.1, far: 12 }); sun.shadow.radius = 16; sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.02; sun.position.set(5, 2.6, 4.2); scene.add(sun, sun.target);
  S.meshes[0].castShadow = S.meshes[0].receiveShadow = true; C.meshes[0].receiveShadow = true;
  const f = frame(scene, g, { frontYaw: YAW }), eye = new THREE.Vector3(), to = new THREE.Vector3(), put = (v, p, at) => v.set(p[0] + at[0], p[1] + at[1], p[2] + at[2]).sub(f.centre).multiplyScalar(f.unit); let was = -1;
  return { scene, loop: 0, elevation: 9.5 * deg, distance: DISTANCE, exposure: look.exposure, paper: true, still: { size: 1.5, x: 0.035, y: -0.02 },
    pose(s, cam) {
      const h = s.h, k = part(h, 0.12, 1); f.set(s, (s.free ? -52 : -YAW) * deg * h); if (k !== was) { S.bend(k); was = k; }
      card.position.set(...REST.map((v, i) => lerp(v, s.free ? [0.05, 0.04, -0.12][i] : OPEN[i], h))); front.transmission = back.transmission = Math.max(0, lerp(0.62, -0.1, k)); if (s.free || !h) return;
      put(eye, EYE, OPEN); put(to, LOOK, OPEN); cam.pos.lerp(eye, h); cam.look.lerp(to, h);
      const zoom = s.kind === "card" ? 0.265 : 0.3, half = 200 / zoom / (FOCAL * 800); cam.wide = lerp(1, half / cam.half, h); cam.centre = h; cam.shift = s.kind === "card" ? [-0.225 * h, 0.03 * h] : [-0.25 * h, 0.0 * h]; // the picture's own framing, moved so the title keeps its room
    } };
}
