// The Boring Phone (Heineken x Bodega, made by HMD on the Nokia 2660 Flip): 108 x 55 x 18.9 mm closed.
// Positions were measured on the campaign board (8.25 px per mm), the film's turnaround and the press photos.
import * as THREE from "three";
import { outline, edge, loft, bodyRings, slab, poly, seam, lines, insetAt, merge } from "./geometry.js";
import { ghost, foil } from "./materials.js";

const W = 55, H = 108, R = 11.8;
export const AXIS = { y: 49.4, z: -4.6 };           // hinge axis
export const OPEN = (160 * Math.PI) / 180;          // fully open, as in the press photo
const LID = { z0: 0.3, z1: 8.6, front: { a: 7, b: 3.9, n: 2.5 }, back: { a: 1.5, b: 1.3, n: 2 } };
const BASE = { z0: -10.3, z1: -0.3, front: { a: 1.3, b: 1.1, n: 2 }, back: { a: 6.6, b: 4.8, n: 2.4 } };
const NOTCH = { x: 15.3, y: 44.9 };

const INNER = [
    [195, 230, 195, 1465], [800, 155, 800, 1700], [295, 500, 295, 668], [395, 500, 395, 668], [505, 235, 505, 553], [600, 335, 600, 668], [697, 335, 697, 668],
    [200, 335, 345, 335], [500, 335, 800, 335], [510, 445, 800, 445], [245, 495, 500, 495], [395, 553, 800, 553], [200, 580, 390, 580], [195, 668, 800, 668],
    [195, 232, 345, 232], [505, 232, 800, 232], [635, 200, 800, 200], [635, 160, 635, 232], [245, 235, 245, 490], [350, 235, 350, 490],
    [200, 1520, 340, 1520], [190, 1590, 330, 1590], [270, 1615, 800, 1615], [270, 1590, 270, 1710], [555, 1620, 555, 1715], [560, 1690, 700, 1690], [420, 1650, 555, 1650], [350, 1615, 350, 1715],
  ];
const OUTER = [
    ...[315, 430, 555, 668, 780, 890, 1025, 1135, 1245, 1355, 1465, 1580].flatMap((y) => [[48, y, 195, y], [800, y, 932, y]]),
    ...[230, 295, 395, 505, 600, 697, 740].map((x) => [x, 44, x, 157]), ...[230, 295, 350, 420, 555, 625, 700, 745].map((x) => [x, 1718, x, 1806]),
    [98, 230, 98, 1600], [880, 230, 880, 1600],
  ];
/* A normal map of grooves (lines in mm) with the fine grain of the plastic, 10 pixels per mm. */
function moulded(list) {
  const w = W * 10, h = H * 10, c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.lineCap = "round";
  for (const [lw, g] of [[13, 215], [9, 150], [5, 70], [2.4, 30]]) { x.strokeStyle = `rgb(${g},${g},${g})`; x.lineWidth = lw; x.beginPath(); list.forEach(([a, b, d, e]) => { x.moveTo((a + W / 2) * 10, (H / 2 - b) * 10); x.lineTo((d + W / 2) * 10, (H / 2 - e) * 10); }); x.stroke(); }
  const s = x.getImageData(0, 0, w, h).data, o = x.createImageData(w, h), at = (i, j) => s[(Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))) * 4] / 255; let r = 9;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { r = (r * 16807) % 2147483647; const n1 = (r % 100) / 100 - 0.5; r = (r * 16807) % 2147483647; const nx = (at(i - 2, j) - at(i + 2, j)) * 0.75 + n1 * 0.1, ny = (at(i, j + 2) - at(i, j - 2)) * 0.75 + ((r % 100) / 100 - 0.5) * 0.1, l = Math.hypot(nx, ny, 1), k = (j * w + i) * 4; o.data[k] = (nx / l) * 127 + 128; o.data[k + 1] = (ny / l) * 127 + 128; o.data[k + 2] = 127 / l + 128; o.data[k + 3] = 255; }
  x.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.channel = 1; return t;
}

export function buildPhone(tex) {
  const phone = new THREE.Group(), base = new THREE.Group(), lid = new THREE.Group(), hinge = new THREE.Group();
  hinge.position.set(0, AXIS.y, AXIS.z); lid.position.set(0, -AXIS.y, -AXIS.z);
  hinge.add(lid); phone.add(base, hinge);

  /* ---------- materials ---------- */
  const std = (color, roughness = 0.5, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  // Matte plastic: the skin scatters reflections (roughness) but the parts just behind it stay readable (blur).
  const plastic = (roughness, blur, thickness, env) => {
    const m = new THREE.MeshPhysicalMaterial({ color: "#fdfdfb", transmission: 1, roughness, thickness, ior: 1.46, specularIntensity: 0.9, attenuationColor: new THREE.Color("#e9e7df"), attenuationDistance: 60, envMapIntensity: env, bumpMap: tex.grain, bumpScale: 0.2 });
    m.onBeforeCompile = (sh) => { sh.uniforms.seeBlur = { value: blur }; sh.fragmentShader = "uniform float seeBlur;\n" + sh.fragmentShader.replace("#include <transmission_fragment>", THREE.ShaderChunk.transmission_fragment.replace("n, v, material.roughness,", "n, v, seeBlur,")); };
    m.customProgramCacheKey = () => "matte-see-through"; return m;
  };
  const px = ([a, b, c, d]) => [(a - 488) / 16.5, (925 - b) / 16.5, (c - 488) / 16.5, (925 - d) / 16.5];
  const inner = INNER.map(px), outer = OUTER.map(px), relief = moulded([...inner, ...outer]); // grooves of the clear shell, as a surface that really bends the light
  const M = {
    face: plastic(0.36, 0.03, 2.6, 0.7), rim: plastic(0.34, 0.06, 4.2, 1.15), backFace: plastic(0.5, 0.08, 0.8, 0.5),
    veil: ghost({ color: "#d9ddd2", base: 0.13, rim: 0.2, power: 2.2, side: THREE.FrontSide }),
    haze: ghost({ color: "#efe8d8", base: 0.15, rim: 0.4, power: 1.8, side: THREE.FrontSide }), wall: ghost({ color: "#8f8e86", base: 0.02, rim: 0.4, power: 2.6 }),
    rib: ghost({ color: "#fbfaf4", base: 0.1, rim: 0.3, power: 2 }),
    crisp: new THREE.MeshBasicMaterial({ color: "#fffefa", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }),
    faint: new THREE.MeshBasicMaterial({ color: "#fffefa", transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
    shade: new THREE.MeshBasicMaterial({ color: "#4a463a", transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }),
    frame: std("#bdbab1", 0.75), frameLight: std("#d9d8d2", 0.6), pad: std("#8b8881", 0.85), foam: std("#a5a29a", 0.9),
    pcbLid: std("#ffffff", 0.42, 0, { map: tex.pcbLid }), pcbBase: std("#ffffff", 0.5, 0, { map: tex.pcbBase }), pcbEdge: std("#0d6e47", 0.6),
    orange: std("#f08a5c", 0.42), flex: std("#ffffff", 0.45, 0, { map: tex.flex }), copper: std("#d69a62", 0.35, 0.85),
    steel: std("#cfcfca", 0.28, 1), dull: std("#a9a59b", 0.5, 0.75), gold: std("#d9b06a", 0.3, 1), black: std("#121312", 0.45), rubber: std("#23221f", 0.7),
    glass: std("#0a0b0a", 0.16), silver: std("#e4e4e1", 0.44, 0.3, { roughnessMap: tex.grain, bumpMap: tex.grain, bumpScale: 0.12 }), chrome: std("#d2d2d0", 0.2, 1),
    groove: std("#6f706b", 0.6, 0.3), lens: std("#07080c", 0.05), white: std("#f1f0ea", 0.55),
  };
  const mesh = (parent, geo, mat, { cast = true, receive = true, order = 0 } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order; parent.add(m); return m;
  };
  const see = { cast: false, receive: false };
  const cyl = (r0, r1, h, seg = 40) => new THREE.CylinderGeometry(r0, r1, h, seg).rotateX(Math.PI / 2);
  const at = (g, x, y, z) => g.translate(x, y, z);

  /* A plane that shows one of the ink masks in a colour. */
  const decal = (parent, map, color, w, h, x, y, z, { flip = false, opacity = 1, rough = 0.55, turn = 0 } = {}) => {
    const g = new THREE.PlaneGeometry(w, h); if (turn) g.rotateZ(turn); if (flip) g.rotateY(Math.PI); g.translate(x, y, z);
    return mesh(parent, g, new THREE.MeshStandardMaterial({ color, roughness: rough, alphaMap: map, transparent: true, opacity, depthWrite: false }), { cast: false, order: 5 });
  };
  /* A lit screen: exact colours, plus a glass layer that only adds reflections. */
  const screen = (parent, map, w, h, x, y, z, flip) => {
    const g = new THREE.PlaneGeometry(w, h); if (flip) g.rotateX(Math.PI); g.translate(x, y, z);
    mesh(parent, g, new THREE.MeshBasicMaterial({ map, toneMapped: false }), see);
  };
  const gloss = (parent, w, h, x, y, z, flip) => {
    const g = new THREE.PlaneGeometry(w, h); if (flip) g.rotateX(Math.PI); g.translate(x, y, z);
    mesh(parent, g, new THREE.MeshPhysicalMaterial({ color: "#000", roughness: 0.32, specularIntensity: 0.35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.3 }), { ...see, order: 4 });
  };

  /* A clear body: frosted skin, plus the faint inner wall you see through it. */
  const body = (parent, spec, notch, warp, [faceMat, backMat], veil) => {
    const f = { ...spec.front }, b = { ...spec.back };
    const geo = loft(bodyRings(spec.z0, spec.z1, b, f, 14), (i) => outline(W, H, R, i, notch), warp);
    { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / W + 0.5; uv[i * 2 + 1] = p.getY(i) / H + 0.5; } geo.setAttribute("uv1", new THREE.BufferAttribute(uv, 2)); }
    for (const m of [M.rim, M.face]) { m.normalMap = relief; m.normalScale.set(2.4, 2.4); }
    mesh(parent, geo, [M.rim, faceMat, backMat], see);
    mesh(parent, geo.clone(), veil ? [M.haze, M.haze, M.veil] : M.haze, { ...see, order: 2 });
    const t = 1.3, fi = { ...f, a: Math.max(f.a - 0.6, 0.8), b: Math.max(f.b - 0.5, 0.7) }, bi = { ...b, a: Math.max(b.a - 0.6, 0.8), b: Math.max(b.b - 0.5, 0.7) };
    const n2 = notch && { x: notch.x + t, y: notch.y - t };
    mesh(parent, loft(bodyRings(spec.z0 + t, spec.z1 - t, bi, fi, 8), (i) => outline(W - 2 * t, H - 2 * t, R - t, i, n2), warp), M.wall, { ...see, order: 2 });
  };
  const inset = insetAt(W, H, R);
  const inside = (pts, m = 2.6) => pts.map(([x, y]) => { let k = 1; while (inset(x * k, y * k) < m && k > 0.7) k -= 0.004; return [x * k, y * k]; });
  const surf = (s, front, off = 0) => { const e = front ? s.front : s.back, c = edge(e.a, e.b, e.n); return (x, y) => (front ? s.z1 - e.b + c(inset(x, y)) + off : s.z0 + e.b - c(inset(x, y)) - off); };

  /* =====================================================  LID  ===================================================== */
  body(lid, LID, null, null, [M.face, M.face]);
  const lidOut = surf(LID, true, 0.03), lidIn = (d) => surf(LID, true, -d), lidBack = surf(LID, false, 0.03);

  // chassis (milky, shows left of the board and from the inside) and the circuit board on the right
  mesh(lid, slab(49.8, 99.4, 9, 3.7, 4.4, 0.1, 0, -0.9), M.frame);
  mesh(lid, slab(49.6, 99.2, 9, 3.1, 3.68, 0.1, 0, -0.9), M.frameLight);
  const board = (() => { // left edge straight at x = -8, right side follows the case
    const o = outline(50.4, 97.4, 8.6, 0, null, 10).map((p) => [p.x, p.y - 2.3]);
    return o.map(([x, y]) => [Math.max(x, -8.1), y]);
  })();
  const dedupe = (pts) => pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  const pcb = (pts, z0, z1, x0, y0, w, h) => { const g = poly(dedupe(pts), z0, z1), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h); return g; };
  const lidPcb = pcb(board, 4.42, 5.1, -8.1, -51, 33.4, 97.4);
  mesh(lid, lidPcb, [M.pcbLid, M.pcbEdge]);
  // the board also shows on the inside, above and below the main screen
  const cut = (y0, y1) => board.filter(([, y]) => y > y0 && y < y1);
  const farPart = [...cut(-60, -34.6), [25.2, -34.6], [4, -34.6], [2, -36.8], [-8.1, -36.8]];
  const nearPart = [[-6.2, 37], [25.2, 37], ...cut(37, 60).filter(([x]) => x > -8), [-6.2, 46.4]];
  const order = (pts) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return dedupe([...pts].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx))); };
  mesh(lid, pcb(order(farPart), 2.5, 3.06, -8.1, -51, 33.4, 97.4), [M.pcbLid, M.pcbEdge]);
  mesh(lid, pcb(order(nearPart), 2.5, 3.06, -8.1, -51, 33.4, 97.4), [M.pcbLid, M.pcbEdge]);

  mesh(lid, slab(35, 46.6, 0.3, 5.15, 7.45, 0.1, 0.5, -8.75), M.frame);
  // cover display: black glass at the surface, lit area inside it
  mesh(lid, slab(36.2, 47.9, 0.25, 7.5, LID.z1 + 0.04, 0.06, 0.5, -8.75), M.glass, { receive: false });
  screen(lid, tex.cover, 30.6, 37.3, 0.45, -6.1, LID.z1 + 0.06);
  gloss(lid, 36, 47.7, 0.5, -8.75, LID.z1 + 0.075);
  // SOCIAL SCALE foil sticker, over the lower edge of the glass
  mesh(lid, new THREE.PlaneGeometry(12.8, 9.8).translate(0.55, -36.8, LID.z1 + 0.11), foil(tex.sticker, { tint: 1, bands: 1.1 }), { ...see });

  // camera
  mesh(lid, slab(6.6, 6.6, 0.8, 4.4, 6.5, 0.15, -11.75, 38.8), M.dull);
  mesh(lid, at(cyl(2.85, 2.95, 1.5), -11.75, 38.8, 7.0), M.steel);
  mesh(lid, at(cyl(2.3, 2.3, 0.1), -11.75, 38.8, 7.77), M.black);
  mesh(lid, at(new THREE.TorusGeometry(2.05, 0.22, 10, 40), -11.75, 38.8, 7.8), M.steel);
  mesh(lid, at(cyl(1.0, 1.35, 0.1), -11.75, 38.8, 7.83), M.lens);
  // camera flex and its connector
  mesh(lid, poly([[-13.3, 36], [-10.2, 36], [-10.2, 33.4], [-7, 33.4], [-7, 28.9], [-10.6, 28.9], [-12.4, 29.8], [-13.3, 31.6]], 5.5, 5.62), M.orange);
  mesh(lid, slab(3.4, 5.4, 0.3, 5.1, 6.4, 0.1, -6.3, 30.3), M.rubber);
  for (let i = 0; i < 6; i++) mesh(lid, slab(0.5, 0.32, 0.05, 6.35, 6.45, 0.02, -7.6, 28.4 + i * 0.75), M.gold, { cast: false });
  // foil antenna strip with its orange head and copper tail
  mesh(lid, slab(3.4, 6, 0.5, 5.35, 5.45, 0.03, -2.6, 49), M.orange);
  mesh(lid, slab(5.4, 12.2, 1.1, 5.5, 5.68, 0.05, -2.65, 39.9), M.dull);
  for (let i = 0; i < 11; i++) mesh(lid, slab(5.2, 0.12, 0.05, 5.69, 5.72, 0.01, -2.65, 34.6 + i * 1.06), M.frame, see);
  mesh(lid, slab(1.3, 3.4, 0.3, 5.35, 5.48, 0.03, -0.9, 32.2), M.copper); mesh(lid, at(cyl(0.55, 0.55, 0.12, 20), -0.9, 31, 5.55), M.gold);
  // flash
  mesh(lid, slab(7.2, 5, 1.2, 5.1, 6.1, 0.2, 11.8, 38.7), M.pcbEdge);
  mesh(lid, slab(6.4, 4.1, 2.05, 6, 7, 0.35, 11.8, 38.7), M.frameLight); mesh(lid, slab(3, 1.9, 0.9, 7, 7.06, 0.02, 11.8, 38.7), std("#e9dfb0", 0.2));
  // flat connector above the screen, bosses, shield plates, chips
  mesh(lid, slab(15.4, 2.1, 0.2, 5.1, 6.1, 0.1, 5.3, 21), M.white); mesh(lid, slab(15.4, 1.3, 0.2, 5.1, 5.7, 0.1, 5.3, 18), M.frame);
  for (let i = 0; i < 14; i++) mesh(lid, slab(0.55, 1.5, 0.05, 6.1, 6.16, 0.02, -1.7 + i * 1.08, 21), M.dull, { cast: false });
  mesh(lid, at(cyl(1.5, 1.5, 0.5), -1.1, 26.7, 5.3), M.white);
  [[12.6, 26.7, 1.8], [15.7, -36.4, 1.4]].forEach(([x, y, r]) => { mesh(lid, at(new THREE.TorusGeometry(r, 0.42, 12, 36), x, y, 6.6), M.rib, { ...see, order: 3 }); mesh(lid, at(new THREE.CylinderGeometry(r, r, 2, 32, 1, true).rotateX(Math.PI / 2), x, y, 5.9), M.rib, { ...see, order: 3 }); });
  mesh(lid, at(cyl(2.7, 2.7, 0.35), 13.6, -39.9, 5.25), M.dull); mesh(lid, at(new THREE.TorusGeometry(2.7, 0.4, 12, 40), 13.6, -39.9, 5.6), M.steel); mesh(lid, at(cyl(0.9, 1.1, 0.6), 13.6, -39.9, 5.6), M.steel);
  mesh(lid, slab(8, 5.6, 0.4, 5.1, 5.35, 0.05, 0, -46), std("#138355", 0.5)); mesh(lid, slab(4.4, 1.6, 0.2, 5.1, 5.9, 0.08, 10.5, -47.2), M.rubber);
  mesh(lid, slab(2.6, 4, 0.2, 5.1, 5.5, 0.06, 8.6, -36.3), M.orange);
  // grey foam and clips down the left side
  [[40, 9, 0], [29, 7, 1], [21.5, 5, 0], [12, 8, 0], [2, 9, 1], [-9, 8, 0], [-18, 6, 1], [-28, 9, 0], [-38, 6, 0]].forEach(([y, h, dark]) => mesh(lid, slab(2.6, h, 0.5, 3.9, 4.75, 0.12, -21.8, y), dark ? M.pad : M.foam));
  [[-14.4, 24.2], [-9.6, 24.2], [-14.4, 19.8], [-9.6, 19.8]].forEach(([x, y]) => mesh(lid, slab(3.8, 3.6, 0.4, 4.4, 4.9, 0.12, x - 0.4, y), M.foam));
  // screws seen through the cover
  [[-19.5, 39.2, 0], [3.6, 39.2, 1], [20.2, 39.2, 1], [-19.3, -46.4, 0], [19.8, -46.4, 1]].forEach(([x, y, ring]) => {
    if (ring) mesh(lid, at(cyl(1.95, 1.95, 1.2), x, y, 5.6), M.rubber);
    mesh(lid, at(cyl(1.15, 1.25, 1), x, y, 6.1), M.gold); mesh(lid, at(cyl(0.45, 0.45, 0.1, 6), x, y, 6.6), M.copper);
  });

  // ribs moulded inside the cover (from the board: about one every 6.5 mm)
  mesh(lid, lines([...inner, ...outer], 0.3, lidIn(1.3), 1.5), M.rib, { ...see, order: 3 });
  mesh(lid, lines(inner, 0.13, lidOut), M.crisp, { ...see, order: 3 });
  mesh(lid, lines(outer, 0.13, lidOut), M.faint, { ...see, order: 3 });
  mesh(lid, lines([...inner, ...outer].map(([a, b, c, d]) => [a + 0.13, b - 0.13, c + 0.13, d - 0.13]), 0.1, lidOut), M.shade, { ...see, order: 3 });
  // zigzag pattern above and below the screen
  const zig = (x0, x1, y0, y1, n) => { const s = [], w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w; s.push([a, y0, a + w / 2, y1], [a + w / 2, y1, a + w, y0], [a, y1, a + w / 2, y0], [a + w / 2, y0, a + w, y1]); } return s; };
  mesh(lid, lines([...zig(-13.5, 13.5, 18, 34, 5), ...zig(-14, 14, -40, -33.4, 5)], 0.1, lidOut), M.faint, { ...see, order: 3 });
  // seam of the front panel, seam around the edge
  mesh(lid, seam(40.4, 95, 5.4, 0.22, lidOut, 0.5, -0.7), M.crisp, { ...see, order: 4 });
  mesh(lid, seam(40.9, 95.5, 5.6, 0.2, lidOut, 0.5, -0.7), M.shade, { ...see, order: 4 });
  const band = (parent, z, t, mat, w = W, h = H, notch = null) => { const o = outline(w + 0.05, h + 0.05, R, 0, notch), pos = [], idx = [], n = o.length; o.forEach((p, i) => { pos.push(p.x, p.y, z, p.x, p.y, z + t); const j = (i + 1) % n; if (Math.hypot(o[j].x - p.x, o[j].y - p.y) < 40) idx.push(i * 2, j * 2, j * 2 + 1, i * 2, j * 2 + 1, i * 2 + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh(parent, g, mat, { ...see, order: 4 }); };
  band(lid, 2.2, 0.16, M.shade); band(lid, 2.36, 0.12, M.crisp);

  /* inside of the lid: main screen, earpiece, screws, print */
  mesh(lid, slab(47.5, 69, 0.3, LID.z0 - 0.04, 2.9, 0.06, 0, 0.5), M.glass, { receive: false });
  screen(lid, tex.main, 47.3, 68.8, 0, 0.5, LID.z0 - 0.06, true);
  gloss(lid, 47.3, 68.8, 0, 0.5, LID.z0 - 0.075, true);
  mesh(lid, poly([[-17.5, -34.4], [3.2, -34.4], [1.6, -36.6], [-2, -36.8], [-2.4, -40.2], [-8.6, -40.2], [-8.8, -36.8], [-17.5, -36.4]], 1.95, 2.1), std("#b9794f", 0.4, 0.3));
  mesh(lid, slab(18, 5.4, 1, 1.7, 2.4, 0.2, 0.4, -44.6), M.white); mesh(lid, slab(14.6, 2.6, 0.8, 1.55, 1.8, 0.1, 0.4, -45), M.rubber);
  mesh(lid, slab(11.5, 0.9, 0.45, LID.z0 - 0.03, 0.6, 0.05, 0.4, -49.9), M.black);
  mesh(lid, poly([[-13.2, 37], [-8.6, 37], [-8.6, 39.2], [-13.2, 39.2]], 2, 2.2), M.orange); mesh(lid, slab(5, 4.2, 0.3, 1.8, 2.8, 0.1, -10.8, 41.4), M.dull);
  mesh(lid, poly([[11, 37], [15.6, 37], [15.6, 41], [11, 41]], 2, 2.2), std("#b9794f", 0.4, 0.3));
  [[-20.4, -44], [18.8, -44.6], [-20.2, 44], [2.8, 43.2], [19.5, 43]].forEach(([x, y]) => {
    mesh(lid, at(cyl(2.1, 2.1, 0.6), x, y, 1.9), M.frameLight); mesh(lid, at(cyl(1.35, 1.35, 0.5), x, y, 1.6), M.steel); mesh(lid, at(cyl(0.6, 0.6, 0.12, 6), x, y, 1.33), M.black);
    mesh(lid, at(new THREE.TorusGeometry(2.15, 0.12, 8, 36), x, y, LID.z0), M.crisp, { ...see, order: 4 });
  });
  decal(lid, tex.print, "#0b0c0b", 16, 14, 0.4, 40.9, LID.z0 - 0.1, { flip: true, turn: Math.PI });
  const inLid = [[-23.5, -36, -23.5, 36], [23.5, -36, 23.5, 36], [-22, -39, -8, -39], [-14, -50, -14, -35], [8, -50, 8, -36], [13.5, -48, 13.5, -35], [-22, 38.5, 22, 38.5], [-14.6, 37, -14.6, 50], [8, 37, 8, 49], [14.8, 37, 14.8, 49]];
  mesh(lid, lines(inLid, 0.12, lidBack), M.crisp, { ...see, order: 4 }); mesh(lid, lines(zig(-15, 15, 35.4, 40, 6), 0.08, surf(LID, false, 0.09)), M.faint, { ...see, order: 6 });
  mesh(lid, seam(52.2, 105.2, 10.4, 0.16, lidBack), M.crisp, { ...see, order: 4 });

  /* hinge barrel: turns with the lid, sits in the bay of the base */
  const barrel = new THREE.Group(); barrel.position.set(0, AXIS.y, AXIS.z); lid.add(barrel);
  const bl = 2 * NOTCH.x - 0.5;
  const tube = new THREE.LatheGeometry([[0, 0], [3.7, 0], [4.1, 0.12], [4.3, 0.45], [4.3, bl - 0.45], [4.1, bl - 0.12], [3.7, bl], [0, bl]].map(([x, y]) => new THREE.Vector2(x, y - bl / 2)), 64).rotateZ(Math.PI / 2);
  mesh(barrel, tube, M.rim, see); mesh(barrel, tube.clone(), M.haze, { ...see, order: 2 });
  const rod = (r, l, x, m) => mesh(barrel, new THREE.CylinderGeometry(r, r, l, 40).rotateZ(Math.PI / 2).translate(x, 0, 0), m);
  rod(2.95, 10.4, 6.6, M.steel); rod(2.2, 1.6, 12.6, M.white); rod(3.05, 0.5, 1.6, M.dull); rod(1.1, 1.2, -13.8, M.white);
  const flexCurve = new THREE.CatmullRomCurve3([[-14, -1, 0.4], [-11.5, -0.6, 1.4], [-8.5, 0.3, 1.7], [-5.5, -0.3, 1.2], [-2.4, 0.4, 0.4], [-0.6, 0.1, 0]].map((p) => new THREE.Vector3(...p)));
  const ribbon = new THREE.TubeGeometry(flexCurve, 40, 1.15, 10); ribbon.scale(1, 1, 0.22); mesh(barrel, ribbon, M.orange);
  // web that joins barrel and lid
  mesh(lid, slab(bl - 1.4, 6.2, 0.8, -1.1, 0.9, 0.3, 0, 49), M.wall, { ...see, order: 2 });

  /* =====================================================  BASE  ==================================================== */
  // the hinge end is scooped at the back, so the open lid can rest there
  const scoop = (v) => { const y0 = 46.6, r = 7.4; if (v.y > y0) { const k = r - Math.sqrt(Math.max(0, r * r - Math.min(v.y - y0, r) ** 2)); const t = (BASE.z1 - v.z) / (BASE.z1 - BASE.z0); v.z += k * 0.72 * t; } };
  body(base, BASE, NOTCH, scoop, [M.face, M.backFace], true);
  const baseFront = surf(BASE, true, 0.02), baseBack = surf(BASE, false, 0.03);

  // white key frame under the plates, circuit board behind it
  mesh(base, slab(49.6, 93.6, 9, -2.2, -1.5, 0.12, 0, -4.6), M.frameLight);
  mesh(base, slab(47.4, 91.6, 9, -4.1, -2.3, 0.12, 0, -4.8), M.frame);
  const bp = dedupe(outline(49.8, 95.4, 9.2, 0, null, 10).map((p) => [p.x, p.y - 4.4]));
  mesh(base, pcb(bp, -5.1, -4.2, -25, -52.2, 50, 95.4), [M.pcbBase, M.pcbEdge]);

  // key plates: brushed matte silver
  mesh(base, slab(46.6, 25.9, 4.6, -1.4, -0.12, 0.14, 0, 27.05), M.silver);
  { // number plate has tight corners at the top and wide ones at the bottom
    const pts = [], arc = (cx, cy, r, a0) => { for (let i = 0; i <= 14; i++) { const a = a0 + (i / 14) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
    const x = 23.1, t = 10.9, b = -49.4; arc(x - 4, t - 4, 4, 0); arc(-x + 4, t - 4, 4, Math.PI / 2); arc(-x + 10, b + 10, 10, Math.PI); arc(x - 10, b + 10, 10, Math.PI * 1.5);
    mesh(base, poly(pts, -1.3, -0.24, 0.12), M.silver);
  }
  const zk = -0.1, flatK = () => zk;
  const rows = [-4.5, -19.4, -34.5];
  mesh(base, lines(rows.map((y) => [-23.1, y, 23.1, y]), 0.26, flatK), M.groove, { cast: false });
  mesh(base, lines(rows.map((y) => [-23.1, y - 0.2, 23.1, y - 0.2]), 0.12, flatK), M.crisp, { ...see, order: 4 });
  [-7.7, 7.7].forEach((x) => { mesh(base, slab(0.62, 60.2, 0.3, -0.5, 0.02, 0.14, x, -19.25), M.white); mesh(base, lines([[x + 0.42, 10.8, x + 0.42, -49.3]], 0.16, flatK), M.shade, { ...see, order: 4 }); mesh(base, lines([[x - 0.42, 10.8, x - 0.42, -49.3]], 0.1, flatK), M.shade, { ...see, order: 4 }); });
  mesh(base, slab(12.4, 11.7, 1.9, -0.4, 0.06, 0.26, 0, -12), M.silver); // the 5 key stands proud
  // soft keys: engraved tabs left and right
  [-1, 1].forEach((s) => {
    const tab = [[23.2, 31.6], [15.8, 31.6], [14.6, 31.1], [14, 30], [14, 23.6], [14.6, 22.5], [15.8, 22], [23.2, 22]].map(([x, y]) => [x * s, y]);
    const seg = tab.slice(1).map((p, i) => [...tab[i], ...p]); seg.push([14 * s, 26.8, 11.2 * s, 26.8]);
    mesh(base, lines(seg, 0.24, () => zk), M.groove, { cast: false }); mesh(base, lines(seg.map(([a, b, c, d]) => [a, b - 0.2, c, d - 0.2]), 0.12, () => zk + 0.005), M.crisp, { ...see, order: 4 });
  });
  // navigation key: polished ring that dips towards a flat silver button
  const ringAt = (list) => loft(list.map(([i, z]) => ({ inset: i, z })), (i) => outline(21.4, 21.4, 8.4, i, null, 16), null, 0.35).translate(0, 27.05, 0);
  mesh(base, ringAt([[0, -0.9], [0, -0.1], [0.18, 0.1], [0.5, 0.16], [0.9, 0.1], [3.2, -0.42], [3.45, -0.46]]), M.chrome);
  mesh(base, slab(14.6, 14.6, 4.9, -0.7, -0.34, 0.1, 0, 27.05), M.groove); mesh(base, slab(13.9, 13.9, 4.7, -0.6, -0.02, 0.24, 0, 27.05), M.silver);
  mesh(base, seam(22, 22, 8.7, 0.24, () => zk, 0, 27.05), M.groove, { cast: false });
  // legends
  decal(base, tex.keys, "#00a95a", 48, 91, 0, -4.5, 0.075, { rough: 0.5 });
  // microphone, finger notch
  mesh(base, at(cyl(0.42, 0.42, 0.1, 20), -7.7, -48.6, 0.0), M.black, { cast: false });
  mesh(base, slab(17.6, 1.5, 0.7, -0.6, -0.16, 0.14, 0, -51.3), M.wall, { ...see, order: 3 }); mesh(base, seam(17.6, 1.5, 0.7, 0.16, () => BASE.z1 + 0.03, 0, -51.3), M.crisp, { ...see, order: 4 });
  // screws and clips around the keys
  [[-22.4, 12.5], [22.4, 12.5], [-19, -50.2], [19, -50.2]].forEach(([x, y]) => { mesh(base, at(cyl(1.1, 1.1, 0.5), x, y, -1.2), M.dull); mesh(base, at(new THREE.TorusGeometry(1.25, 0.16, 8, 28), x, y, -0.8), M.steel); });
  const clip = []; [[25, 36], [25, 24], [25, 4], [25, -11], [25, -26], [25, -38]].forEach(([x, y]) => [-1, 1].forEach((s) => clip.push([s * (x - 0.6), y + 1.5, s * (x + 0.7), y + 1.5], [s * (x + 0.7), y + 1.5, s * (x + 0.7), y - 1.5], [s * (x + 0.7), y - 1.5, s * (x - 0.6), y - 1.5])));
  [-13, 0, 13].forEach((x) => clip.push([x - 1, 12.9, x + 1, 12.9], [x + 1, 12.9, x + 1, 12.1], [x + 1, 12.1, x - 1, 12.1]));
  mesh(base, lines(clip, 0.14, baseFront), M.crisp, { ...see, order: 4 });
  mesh(base, seam(52.4, 95.5, 10.6, 0.16, baseFront, 0, -4.6), M.crisp, { ...see, order: 4 });

  // hinge end: small parts under the clear ears
  mesh(base, slab(4.6, 3.6, 0.3, -4.2, -2, 0.1, -18.6, 43.3), M.rubber); mesh(base, slab(3, 5, 0.3, -4, -2.4, 0.1, 19.6, 44.4), M.white);
  mesh(base, poly(inside([[-24.6, 40.8], [-16.6, 40.8], [-16.6, 42], [-22, 46], [-24.6, 44]]), -5.6, -5.45), M.orange); mesh(base, poly(inside([[17, 40.8], [24.8, 40.8], [24.8, 45], [21.5, 47.6], [17, 43]]), -5.6, -5.45), M.orange);

  /* back: battery, flex circuits, speaker slot */
  const by = -8;
  mesh(base, slab(45.6, 62.3, 1, -9.0, -5.15, 0.35, 1.1, by), std("#c9c9c6", 0.4, 0.3));
  mesh(base, slab(44, 1.7, 0.3, -8.95, -5.2, 0.1, 1.1, by + 31.4), M.rubber); mesh(base, slab(44, 0.9, 0.3, -8.9, -5.2, 0.1, 1.1, by - 31.3), M.rubber);
  mesh(base, new THREE.PlaneGeometry(45, 60.8).rotateY(Math.PI).translate(1.1, by, -9.06), foil(tex.battery, { bands: 3.1 }), see);
  mesh(base, slab(9, 4.6, 0.3, -7.2, -5.1, 0.15, 14.4, 26.3), M.rubber); [-3, -0.4, 2.2].forEach((d) => mesh(base, slab(0.8, 2.6, 0.2, -7.4, -7.15, 0.05, 14.4 + d, 25.8), M.gold));
  { // bottom antenna flex, printed
    const g = poly(inside([[-19.6, -41.6], [-12, -41.6], [-9.6, -44], [4.5, -44], [7, -41.4], [13.5, -41.4], [16.6, -40.6], [24.6, -39.9], [24.4, -44.5], [21, -50.4], [17, -52.4], [-14.5, -52.4], [-19.6, -49.5]]), -7.35, -7.2), u = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) u.setXY(i, 1 - (p.getX(i) + 20) / 45, (p.getY(i) + 52.6) / 13); mesh(base, g, M.flex);
  }
  // orange blocks along both sides, seen through the clear wall
  [[31, 17], [12, 17], [-6.5, 16], [-20, 7]].forEach(([y, h]) => [-1, 1].forEach((s) => mesh(base, slab(1.1, h, 0.3, -8.2, -1.5, 0.12, s * 25.75, y), M.orange)));
  // orange flex at the hinge end and down both sides
  mesh(base, poly(inside([[25.6, 50.4], [19.4, 50.6], [18.6, 47.4], [21.4, 45.2], [21, 42.6], [17.6, 42.4], [17.6, 32.8], [22.6, 32.8], [23.2, 42], [25.8, 45]]), -7.0, -6.86), M.orange);
  mesh(base, poly(inside([[-8, 42.6], [-14.2, 44.6], [-19, 50.4], [-25, 48.6], [-25.6, 38], [-23.6, 33.4], [-19.4, 33.8], [-19.2, 38.4], [-8, 38.6]]), -7.0, -6.86), M.orange);
  mesh(base, poly(inside([[-26, 30], [-24, 30], [-24, 12], [-22.6, 11.6], [-22.6, 3], [-24, 2.6], [-24, -7], [-22.8, -7.4], [-22.8, -17], [-24, -17.4], [-24, -32], [-26, -32]]), -6.6, -6.45), M.orange);
  mesh(base, poly(inside([[26, 12], [24.2, 12], [24.2, 6.4], [25, 6], [25, -3], [26, -3]]), -6.6, -6.45), M.orange); mesh(base, poly(inside([[25.8, -38], [23.4, -38], [23.4, -43.6], [25.2, -43.6]]), -6.8, -6.65), M.orange);
  [[-9, 37, 3, 6], [9.5, 35.5, 2.6, 7], [-17, 28.2, 5, 4.2]].forEach(([x, y, w, h]) => mesh(base, slab(w, h, 0.2, -6, -5.1, 0.1, x, y), M.pad));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) mesh(base, slab(1.7, 1.2, 0.3, -5.25, -5.1, 0.03, -3.6 + i * 2.5, 27.4 + j * 1.8), M.pcbEdge);
  // speaker slot (cut through the cover: the green board shows sharp), print, seams
  mesh(base, slab(8.8, 1.75, 0.85, BASE.z0 - 0.03, BASE.z0 + 0.4, 0.05, 1.4, 34.2), std("#0c5a30", 0.35)); mesh(base, slab(0.7, 1.7, 0.1, BASE.z0 - 0.05, BASE.z0 + 0.3, 0.03, 0.6, 34.2), std("#8fc7a4", 0.4));
  const backSee = { ...see, order: 4 };
  mesh(base, seam(9.6, 2.6, 1.25, 0.2, () => BASE.z0 - 0.04, 1.4, 34.2), M.crisp, backSee);
  [40, 31.9, 27.4].forEach((y) => mesh(base, at(new THREE.TorusGeometry(0.62, 0.09, 8, 24), 1.4, y, BASE.z0 - 0.02), M.crisp, backSee));
  mesh(base, seam(41, 87.6, 6.2, 0.2, baseBack, 0.4, -2.2), M.crisp, backSee); mesh(base, seam(41.5, 88.1, 6.4, 0.18, baseBack, 0.4, -2.2), M.shade, backSee);
  mesh(base, seam(32, 1.2, 0.5, 0.14, baseBack, 0, 42.9), M.crisp, backSee);
  [[16.5, 1.7], [14.2, 1.7], [10.45, 4.1], [5, 1.7], [2, 4], [-3.8, 3.6], [-8.4, 3.6], [-13.5, 1.7]].forEach(([x, w]) => mesh(base, slab(w, 1.6, 0.79, BASE.z0 - 0.05, BASE.z0 + 0.2, 0.02, x, -42.2), M.white, { cast: false }));

  /* sides: volume and SOS keys, headset socket, USB, charging contacts, prints */
  const key = (y, h) => { const g = slab(h, 3.3, 1.2, 0, 0.75, 0.3).rotateZ(Math.PI / 2).rotateY(Math.PI / 2); mesh(base, g.translate(27.35, y, -3.9), M.silver, { cast: false }); const s = seam(h + 0.9, 4.2, 1.6, 0.18, () => 0).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(27.53, y, -3.9); mesh(base, s, M.crisp, backSee); mesh(base, slab(h + 0.4, 3.7, 1.4, 0, 0.12, 0.03).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(27.4, y, -3.9), std("#4e6a5a", 0.5), see); };
  key(27.2, 20.4); key(-15.3, 11.6);
  const left = (g, y, z, m, o = see) => mesh(base, g.rotateY(-Math.PI / 2).translate(-27.45, y, z), m, o);
  left(new THREE.TorusGeometry(2.05, 0.36, 14, 44), 28, -4.4, M.steel); left(new THREE.CircleGeometry(1.95, 40).translate(0, 0, 0.03), 28, -4.4, M.black);
  left(seam(3.6, 9.6, 1.7, 0.4, () => 0.06), -36, -4.2, M.steel); left(slab(2.9, 8.9, 1.4, -0.1, 0.05, 0.03), -36, -4.2, M.black); left(slab(0.8, 6.2, 0.2, 0.02, 0.09, 0.02), -36, -4.2, M.dull);
  { // charging cradle connector (no. 16 in the user guide): one shallow recess with two small flat contacts, not a socket
    const down = (g, x, y = 0) => g.rotateX(Math.PI / 2).translate(x, -54.02 - y, -3.9);
    mesh(base, down(slab(17.4, 4.4, 1.5, 0, 0.03, 0.01), 0), M.shade, { ...see, order: 4 });
    mesh(base, down(seam(17.8, 4.8, 1.7, 0.26, () => 0), 0, 0.04), M.crisp, { ...backSee, order: 5 }); mesh(base, down(seam(17.2, 4.2, 1.4, 0.14, () => 0), 0, 0.045), M.shade, { ...backSee, order: 5 });
    [-4.8, 4.8].forEach((x) => { mesh(base, down(slab(2.5, 1.9, 0.3, 0, 0.1, 0.05), x, 0.02), M.gold, see); mesh(base, down(seam(3.3, 2.7, 0.6, 0.2, () => 0), x, 0.05), M.crisp, { ...backSee, order: 5 }); mesh(base, down(seam(2.8, 2.2, 0.4, 0.16, () => 0), x, 0.05), M.shade, { ...backSee, order: 5 }); });
  }
  band(base, -2.1, 0.12, M.crisp, W, H, NOTCH);

  const curved = (map, len, high, side, y, d0, up) => { // a line of type wrapped on the rounded edge
    const e = edge(BASE.back.a, BASE.back.b, BASE.back.n), n = 12, pts = []; let d = d0, s = 0; const P = (q) => [27.5 - q, BASE.z0 + BASE.back.b - e(q)];
    pts.push([...P(d), 0]); while (s < high) { const a = P(d); d += 0.02; const b = P(d); s += Math.hypot(b[0] - a[0], b[1] - a[1]); pts.push([...b, Math.min(s / high, 1)]); }
    const pos = [], uv = [], idx = []; const pick = Array.from({ length: n + 1 }, (_, i) => pts[Math.round((i / n) * (pts.length - 1))]);
    pick.forEach(([x, z, v]) => { [0, 1].forEach((u) => { pos.push(side * (x + 0.04), y + (u - 0.5) * len * up, z - 0.04); uv.push(u, side * up > 0 ? 1 - v : v); }); });
    for (let i = 0; i < n; i++) { const a = i * 2; side * up > 0 ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mesh(base, g, new THREE.MeshStandardMaterial({ color: "#fdfdfb", roughness: 0.5, alphaMap: map, transparent: true, depthWrite: false, side: THREE.DoubleSide, emissive: "#55544f" }), { ...see, order: 6 });
  };
  curved(tex.sideRight, 33, 3.6, 1, 3.8, 0.75, 1);
  curved(tex.sideLeft, 56, 3.0, -1, -4.2, 0.9, 1);

  [base, lid, barrel].forEach(join);
  phone.userData = { hinge, base, lid, materials: M };
  return phone;
}

/* Merges the parts that share a parent, a material and a drawing order: some 600 draws become about 100. */
function join(group) {
  const sets = new Map();
  group.children.filter((m) => m.isMesh && !Array.isArray(m.material)).forEach((m) => {
    const k = [m.material.uuid, m.renderOrder, m.castShadow, m.receiveShadow].join(); sets.has(k) ? sets.get(k).push(m) : sets.set(k, [m]);
  });
  sets.forEach((list) => {
    if (list.length < 2) return;
    const geos = list.map(({ geometry }) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(); g.clearGroups();
      if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      Object.keys(g.attributes).forEach((a) => ["position", "normal", "uv"].includes(a) || g.deleteAttribute(a)); return g;
    });
    const one = new THREE.Mesh(merge(geos), list[0].material);
    Object.assign(one, { renderOrder: list[0].renderOrder, castShadow: list[0].castShadow, receiveShadow: list[0].receiveShadow });
    list.forEach((m) => { m.geometry.dispose(); group.remove(m); }); group.add(one);
  });
}
