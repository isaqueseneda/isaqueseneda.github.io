// ShieldFont: the milky sheet with the text people read, over the glossy dark card with what AI reads, as in the film (videos/shieldfont.mp4).
// At rest: the pose of the film at 0:50. Hover: the sheet peels back into the exact bend of images/shieldfont-thumb.jpg. The curl is the one
// of the Blender scene: everything past a fold line rolls round a cylinder. Both cameras were fitted to points measured on those pictures.
import * as THREE from "three";
import { DISTANCE, frame, lerp, loadImage, part, texture } from "../kit.js";
const W = 0.5, H = 0.4, CORNER = 0.014, THICK = 0.0016;
const BEND = { fold: 0.1103, angle: 0.328, R: 0.1073, theta: 1.4566 };
const REST = { card: [-0.001, 0.0017, -0.2712], eye: [1.2876, 0.5799, 1.7793], look: [0.1031, 0.0222, 0] }, FILM = { f: 4235, h: 938, x: 14.5 / 938, y: 3.5 / 938 }; // pixels of the 1920 px film frame: focal length, height of both panels, middle of the picture seen from their middle
const OPEN = { card: [0.0059, 0.0462, -0.1769], eye: [0.4284, 0, 0.4252], look: [0.0181, 0.2229, -0.1769], f: 2616 }; // pixels of the 1600 px thumbnail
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
    const ca = Math.cos(BEND.angle), sa = Math.sin(BEND.angle), th = BEND.theta * k, fold = BEND.fold - 0.17 * (1 - k), L = BEND.R * BEND.theta + 0.2 * (1 - k), R = L / Math.max(th, 1e-3), // as it relaxes the bend spreads over more of the sheet, so it rolls open and never creases
      pa = A.attributes.position.array, na = A.attributes.normal.array, pb = B.attributes.position.array, nb = B.attributes.normal.array;
    pts.forEach(([x, y], i) => { const s = x * ca + y * sa - fold; let q = x, w = y, z = 0, t = 0; if (s > 0 && k > 1e-3) { t = Math.min(s / R, th); const r = Math.max(0, s - L), out = R * Math.sin(t) + r * Math.cos(th) - s; q += out * ca; w += out * sa; z = R * (1 - Math.cos(t)) + r * Math.sin(th); } const nx = -Math.sin(t) * ca, ny = -Math.sin(t) * sa, nz = Math.cos(t); na.set([nx, ny, nz], i * 3); nb.set([-nx, -ny, -nz], i * 3); pa.set([q, w, z], i * 3); pb.set([q - nx * thick, w - ny * thick, z - nz * thick], i * 3); });
    const pe = E.attributes.position.array; rim.forEach((r, i) => { pe.set(pa.subarray(r * 3, r * 3 + 3), i * 6); pe.set(pb.subarray(r * 3, r * 3 + 3), i * 6 + 3); }); E.computeVertexNormals(); for (const g of [A, B, E]) { g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; }
  }; bend(0); return { bend, meshes };
}
// Dark mode has its own sheet: see-through smoked glass with light text, which blurs the card behind it and lets the page through (partly transparent pixels).
// Light and gloss are drawn here rather than by three.js: the sheet stays white on any page colour and only darkens, softly, where the card stands behind it.
const VERT = "varying vec3 vP, vN; varying vec2 vUv; void main() { vP = position; vN = normal; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const HEAD = "precision highp float; varying vec3 vP, vN; varying vec2 vUv; uniform sampler2D map, behindMap; uniform vec3 eye, card; uniform float open, dark; float line() { vec2 b = vec2(0.25, 0.2), q = abs((vUv - 0.5) * 2.0 * b) - b + 0.014; float d = 0.014 - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0); return 1.0 - smoothstep(0.6, 1.9, d / fwidth(d)); } float lobe(vec3 r, vec3 c, float w) { vec3 d = r - normalize(c); return exp(-dot(d, d) / (w * w)); } float soft(float x, float h, float s) { return 0.5 * (tanh((x + h) / s) - tanh((x - h) / s)); }\n";
const GLASS = `vec4 glass(vec3 V, vec3 N, vec3 R, float ink, float layer) { // colour already multiplied by its opacity
  float t = (card.z - vP.z) / V.z, s = 0.003 + 0.034 * max(t, 0.0), there = 0.0; vec2 q = (vP + V * t - card).xy; vec3 seen = vec3(0.0); if (t > 0.0) { there = soft(q.x, 0.25, s) * soft(q.y, 0.2, s); float lod = log2(max(1.0, s * 0.55 * 4800.0)); for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 16.0) * s; seen += textureLod(behindMap, (q + r * vec2(cos(a), sin(a))) / vec2(0.5, 0.4) + 0.5, lod).rgb / 16.0; } }
  float body = mix(0.12, 0.17, open); vec4 c = vec4((vec3(body) + seen * 0.85) * there, there); float sheen = mix(0.1 + 0.07 * smoothstep(0.75, 0.0, distance(vUv, vec2(0.1, 1.0))), 0.085, open) + 0.05 * lobe(R, vec3(-0.505, -0.2, 0.84), 0.11) + 0.05 * lobe(R, vec3(-0.62, -0.32, 0.72), 0.06) + open * 0.13 * smoothstep(-0.95, -0.55, R.x) * smoothstep(-0.2, -0.5, R.x) + 0.16 * pow(1.0 - abs(dot(N, V)), 3.0) + layer;
  c = c * (1.0 - sheen) + sheen; c = mix(c, vec4(vec3(0.8, 0.8, 0.785), 1.0), ink); float e = line() * 0.34; return c * (1.0 - e) + e; }
`;
const SHEET = HEAD + GLASS + `void main() {
  vec3 V = normalize(vP - eye), N = normalize(vN); float side = gl_FrontFacing ? 1.0 : 0.0, ink = texture2D(map, vUv, -0.6).r; vec3 R = reflect(V, dot(N, V) > 0.0 ? -N : N);
  if (dark > 0.5) { gl_FragColor = glass(V, N, R, ink * 0.95, 0.0); return; }
  float t = (card.z - vP.z) / V.z, s = 0.012 + 0.22 * max(t, 0.0); vec2 q = (vP + V * t - card).xy; float behind = t > 0.0 ? soft(q.x, ${W / 2}, s) * soft(q.y, ${H / 2}, s) : 0.0;
  float light = 0.88 + 0.12 * dot(N, normalize(vec3(0.5, 0.5, 0.75))) / 0.9; vec3 c = mix(vec3(0.955, 0.955, 0.942), vec3(0.925, 0.925, 0.915), open) * light;
  c = mix(c, vec3(0.485, 0.48, 0.475), behind * mix(0.95, 0.24, open) );
  c += vec3(0.2, 0.19, 0.195) * lobe(R, vec3(-0.505, -0.2, 0.84), 0.075) * (1.0 - open) * behind; // the window, mirrored in the gloss: top right
  c += vec3(0.07) * lobe(R, vec3(-0.6, -0.29, 0.74), 0.05) * (1.0 - open);
  c += vec3(0.085) * open * (smoothstep(-0.95, -0.55, R.x) * smoothstep(-0.2, -0.5, R.x)); // and running along the bend
  c += 0.10 * pow(1.0 - abs(dot(N, V)), 4.0);
  c = mix(c, mix(vec3(0.29, 0.29, 0.285), c, 0.16), ink * 0.96); gl_FragColor = vec4(min(c, 1.0), 1.0);
}`;
const BACK = HEAD + GLASS + `void main() { vec3 V = normalize(vP - eye), N = normalize(vN); float ink = texture2D(map, vUv).r; if (dark > 0.5) { gl_FragColor = glass(V, N, reflect(V, N), ink * 0.4, 0.1); return; } vec3 c = vec3(0.915, 0.915, 0.905) * (0.9 + 0.1 * abs(dot(N, V))); c += 0.06 * smoothstep(0.5, 1.0, 1.0 - abs(dot(N, V))); c -= 0.05 * open * smoothstep(0.35, 0.0, vP.z - 0.02); c = mix(c, vec3(0.6), ink * 0.5); gl_FragColor = vec4(min(c, 1.0), 1.0); }`;
const CARD = HEAD + `uniform float smoke; void main() {
  vec3 V = normalize(vP + card - eye), N = normalize(vN), R = reflect(V, dot(N, V) > 0.0 ? -N : N), print = texture2D(map, vUv, -0.6).rgb; float base = 0.108 + 0.06 * lobe(R, vec3(-0.45, -0.17, 0.87), 0.09) + 0.03 * vUv.y;
  float lit = 0.225 + 0.075 * vUv.y + 0.05 * vUv.x + 0.2 * exp(-dot((vUv - vec2(0.97, 1.0)) * vec2(1.0, 1.3), (vUv - vec2(0.97, 1.0)) * vec2(1.0, 1.3)) / 0.02); lit *= mix(1.0, 0.68, dark); vec3 c = vec3(mix(base, lit, open) + dark * 0.14 * line()); c = c + print * (0.94 - c);
  gl_FragColor = vec4(c, 1.0) * mix(1.0, 0.72, smoke); if (smoke > 0.5) gl_FragColor = vec4(c, 0.72);
}`;
const EDGE = "precision highp float; uniform float tone, dark; void main() { gl_FragColor = dark > 0.5 ? vec4(vec3(0.36), 0.62) : vec4(vec3(tone), 1.0); }";
export async function build({ base }) {
  const scene = new THREE.Scene(), g = new THREE.Group(), card = new THREE.Group(), sheet = new THREE.Group(); g.add(card, sheet);
  const [bi, ii] = await Promise.all(["shieldfont-back", "shieldfont-ink"].map((n) => loadImage(`${base}images/3d/lab/${n}.webp`))), print = [bi, ii].map((im) => { const t = texture(im, { srgb: false }); t.anisotropy = 16; return t; });
  const u = { eye: { value: new THREE.Vector3() }, card: { value: new THREE.Vector3() }, open: { value: 0 }, dark: { value: 0 }, behindMap: { value: print[0] } }, mat = (fragmentShader, map, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: { ...u, map: { value: map }, smoke: { value: o.transparent ? 1 : 0 } }, toneMapped: false, ...o }), edge = (tone) => new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: EDGE, uniforms: { tone: { value: tone }, dark: u.dark }, toneMapped: false });
  const S = panel(sheet, 130, 60, THICK, mat(SHEET, print[1]), mat(BACK, print[1]), edge(0.98)); panel(card, 40, 32, 0.0032, mat(CARD, print[0]), mat(CARD, print[0], { transparent: true }), edge(0.42)); // from behind, the card is smoked glass
  card.position.set(...REST.card); const f = frame(scene, g), a = new THREE.Vector3(), b = new THREE.Vector3(), put = (v, p) => v.set(...p).sub(f.centre).multiplyScalar(f.unit); let was = -1;
  return { scene, loop: 0, elevation: 0, distance: DISTANCE, still: { size: 1, x: FILM.x, y: FILM.y },
    pose(s, cam) {
      const h = s.h, k = part(h, 0.12, 1); f.set(s); if (k !== was) { S.bend(k); was = k; } u.open.value = part(h, 0, 0.8); u.dark.value = document.documentElement.classList.contains("dark-mode") ? 1 : 0; const to = s.free ? [0.03, 0.02, -0.2] : OPEN.card; card.position.set(...REST.card.map((v, i) => lerp(v, to[i], h)));
      put(cam.pos, REST.eye); put(cam.look, REST.look); let half = FILM.h / (2 * FILM.f * cam.share);
      if (!s.free && h) { const zoom = s.kind === "card" ? 0.265 : 0.3; cam.pos.lerp(put(a, OPEN.eye), h); cam.look.lerp(put(b, OPEN.look), h); half = 1 / lerp(1 / half, (zoom * OPEN.f) / 200, h); cam.centre = h; cam.shift = s.kind === "card" ? [-0.225 * h, 0.03 * h] : [-0.25 * h, 0]; } // the picture's own framing, moved so the title keeps its room
      cam.wide = half / cam.half; f.holder.updateMatrixWorld(true); sheet.updateWorldMatrix(true, false); u.eye.value.copy(cam.pos); sheet.worldToLocal(u.eye.value); u.card.value.copy(card.position);
    } };
}
