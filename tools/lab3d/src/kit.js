// Shared parts for the objects: lights, fine surfaces, model loading, and the framing the old turntable renders used.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
export const deg = Math.PI / 180, clamp01 = (x) => Math.min(1, Math.max(0, x)), lerp = THREE.MathUtils.lerp;
export const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); }, part = (x, a, b) => ease((x - a) / (b - a));

/* A dark product studio (softboxes, two rim strips, top light, low front strip) or a plain room. */
function studioScene(o = {}) {
  const sc = new THREE.Scene(), room = new THREE.SphereGeometry(30, 32, 16), col = [], p = room.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 30, v = (o.room ?? 1) * (t > 0 ? 0.16 + 0.22 * t : 0.16 + 0.1 * t); col.push(v, v, v * 1.04); }
  room.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); sc.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const box = (w, h, pos, k, tint = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(tint[0] * k, tint[1] * k, tint[2] * k); m.position.set(...pos); m.lookAt(0, 0, 0); sc.add(m); };
  box(9, 6, [-8, 6, 7], o.key ?? 11, [1, 0.97, 0.92]); box(7, 7, [9, 1.5, 6], o.fill ?? 3.5); box(1.4, 12, [-7, 1, -7], o.rim ?? 14, [0.95, 0.98, 1]); box(1.4, 12, [8, 1, -6], (o.rim ?? 14) * 0.85, [0.9, 0.95, 1]);
  box(10, 10, [0, 12, 0], o.top ?? 6); box(10, 1.6, [0, -2.5, 10], o.front ?? 3); box(14, 14, [0, -11, 0], o.floor ?? 0.6); if (o.cam) box(9, 6, [3, 4, 12], o.cam);
  return sc;
}
export function environments(renderer) {
  const made = {}, pm = new THREE.PMREMGenerator(renderer);
  return { studio: (o) => (made["s" + JSON.stringify(o || {})] ||= pm.fromScene(studioScene(o), 0.015).texture), room: () => (made.room ||= pm.fromScene(new RoomEnvironment(), 0.03).texture), custom: (key, make) => (made[key] ||= make(renderer)) };
}
/* The studio look of the first thumbnails: same environment, same three lights. */
export function studioLook(scene, env, { studio, exposure = 1 } = {}) {
  scene.environment = env.studio(studio); scene.add(new THREE.HemisphereLight("#f2f4ff", "#141414", 0.25));
  const a = new THREE.DirectionalLight("#fff4ea", 1.5), b = new THREE.DirectionalLight("#dfe8ff", 1.8); a.position.set(-4, 5, 4); b.position.set(4, 2, -5); scene.add(a, b); return { exposure, key: a };
}

const canvas = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; };
export const paint = (w, h, draw, srgb = true) => { const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
export const loadImage = (src) => new Promise((ok, no) => { const im = new Image(); im.decoding = "async"; im.onload = () => ok(im); im.onerror = () => no(new Error("picture " + src)); im.src = src; });
export const texture = (im, { flipY = true, srgb = true } = {}) => { const t = new THREE.Texture(im); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = flipY; t.anisotropy = 8; t.needsUpdate = true; return t; };
/* A turned profile from [radius, y down] points, read top to bottom on a straight-on picture. */
export const lathe = (pts, yTop, segs = 96) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0), yTop - y)).reverse(), segs);
export const random = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let grainTex; const frostTex = {};
export function grain() { // faint brushing, as a roughness map
  if (grainTex) return grainTex; const rnd = random(11);
  grainTex = paint(256, 256, (x) => { const img = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (rnd() - 0.5) * 46 + Math.sin(Math.floor(i / 256) * 0.9) * 6; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; } x.putImageData(img, 0, 0); }, false);
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping; grainTex.repeat.set(6, 6); return grainTex;
}
export function frost(repeat = 8) { // bead-blasted metal, frosted glass, powder coat: a fine random surface, as a normal map
  if (frostTex[repeat]) return frostTex[repeat]; const N = 128, rnd = random(5); let h = Float32Array.from({ length: N * N }, rnd);
  for (let k = 0; k < 2; k++) { const t = h.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += t[((y + j + N) % N) * N + ((x + i + N) % N)]; h[y * N + x] = s / 9; } }
  const t = paint(N, N, (c) => { const img = c.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let nx = -(h[y * N + ((x + 1) % N)] - h[y * N + ((x - 1 + N) % N)]) * 6, ny = -(h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x]) * 6; const l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4; img.data.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, 127 / l + 128, 255], i); } c.putImageData(img, 0, 0); }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat * 4, repeat * 4); return (frostTex[repeat] = t);
}
export const loaders = () => Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]);
export async function loadModel(url) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await loaders();
  return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;
}
export function restyle(root, rules) { // rules: [{ match: /mesh name | material name/, color, metalness, ... }]
  const seen = new Map(); root.traverse((n) => { if (!n.isMesh || n.material.isMeshBasicMaterial) return; const m = n.material, r = rules.find((q) => q.match.test(`${n.name} | ${m.name}`)); if (!r) return; if (!seen.has(m)) seen.set(m, surface(m, r)); n.material = seen.get(m); });
}
export function surface(m, r) {
  const p = new THREE.MeshPhysicalMaterial(); if (m) THREE.MeshStandardMaterial.prototype.copy.call(p, m); const { match, frost: f, frostRepeat = 8, grain: g, ...rest } = r;
  for (const [k, v] of Object.entries(rest)) k === "color" ? p.color.set(v) : (p[k] = v); if (f) { p.normalMap = frost(frostRepeat); p.normalScale.set(f, f); } if (g) p.roughnessMap = grain(); return p;
}
/* Centre an object on its middle, scale it to a sphere of radius 1 and stand it on a turning axis, exactly as the first thumbnails were framed. */
export function frame(scene, device, { foot = 0, frontYaw = 0 } = {}) {
  const pivot = new THREE.Group(), holder = new THREE.Group(), tilt = new THREE.Group(), box = new THREE.Box3(), each = (f) => device.traverse((n) => { if (n.isMesh && n.visible) f(n); });
  device.updateMatrixWorld(true); each((n) => box.expandByObject(n, true)); const c = box.getCenter(new THREE.Vector3()); let radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  if (foot) { // the axis goes through the middle of the lowest part
    const v = new THREE.Vector3(), lo = new THREE.Box3(), cut = box.min.y + (box.max.y - box.min.y) * foot, pts = []; each((n) => { const p = n.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld); pts.push(v.x, v.y, v.z); if (v.y <= cut) lo.expandByPoint(v); } });
    const l = lo.getCenter(new THREE.Vector3()); c.x = l.x; c.z = l.z; radius = 0; for (let i = 0; i < pts.length; i += 3) radius = Math.max(radius, Math.hypot(pts[i] - c.x, pts[i + 1] - c.y, pts[i + 2] - c.z));
  }
  device.position.sub(c); pivot.add(device); tilt.add(pivot); holder.add(tilt); holder.scale.setScalar(1 / radius); scene.add(holder);
  const pose = new THREE.Quaternion(), yq = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), home = new THREE.Quaternion().setFromAxisAngle(Y, frontYaw * deg);
  return { holder, pivot, tilt, radius, centre: c, box, unit: 1 / radius,
    set(s, extra = 0, k = 1) { pose.copy(home); pose.premultiply(yq.setFromAxisAngle(Y, (s.yaw + extra) * k)); if (s.q) pose.premultiply(s.q); pivot.quaternion.copy(pose); },
    /* how much the front faces us, 0 to 1: scenes that need the front fade while the object is turned away */
    facing(s) { const z = new THREE.Vector3(0, 0, 1).applyAxisAngle(Y, s.yaw); if (s.q) z.applyQuaternion(s.q); return ease((z.z - 0.75) / 0.23); } };
}
export const BEAT = Math.PI / 2; // one slow cycle every 4 s: every idle movement uses whole multiples of it, so a 4 s clip loops without a seam
export const DISTANCE = 1.02 / Math.sin(12 * deg);
/* Soft round puff for mist, gas and glows. */
let puffTex; export const puff = () => (puffTex ||= paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
/* The Apple mark, about `h` high, centred, facing +z. */
export async function apple(h, depth = 0.02) {
  const { SVGLoader } = await import("three/examples/jsm/loaders/SVGLoader.js");
  const d = "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";
  const shapes = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap((p) => p.toShapes()), g = new THREE.ExtrudeGeometry(shapes, { depth: depth * (24 / h), bevelEnabled: false, curveSegments: 14 });
  g.rotateX(Math.PI); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.scale(h / 24, h / 24, h / 24); return g;
}
