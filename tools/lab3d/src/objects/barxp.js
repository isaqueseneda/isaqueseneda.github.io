// Bar Experience badge (Heineken): the site's own artwork, in three separate layers. The two ribbons hang behind, then the green
// rosette, then the white centre. Hover: the badge (green and white, one piece) lifts off the two ribbons, which sway late behind it.
import * as THREE from "three";
import { BEAT, DISTANCE, deg, frame, lerp, loadImage, paint, texture } from "../kit.js";
import art from "./barxp-outline.json";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), envMap = (scene.environment = env.room()); scene.environmentIntensity = 1.25; scene.environmentRotation.set(-25 * deg, 40 * deg, 0);
  scene.add(new THREE.HemisphereLight("#f4f6ff", "#1a1a1a", 0.35)); [["#fff3e6", 2.4, -4, 3.5, 3], ["#cfe0ff", 3.9, 3.5, 2, -4], ["#ffffff", 0.6, 0, -3, 2]].forEach(([c, i, x, y, z]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); });
  const { w, h, disc: [cx, cy, r], outline } = art, U = (x, y) => new THREE.Vector2(x / w, (h - y) / w), im = await loadImage(base + "images/3d/lab/barxp-front.webp"), map = texture(im), g = new THREE.Group();
  const under = paint(w * 2, h * 2, (c) => { c.scale(2, 2); c.drawImage(im, 0, 0, w, h); const k = c.createLinearGradient(cx - r, 0, cx + r, 0); [[0, "#3d8841"], [0.5, "#38803c"], [1, "#255c30"]].forEach(([p, v]) => k.addColorStop(p, v)); c.fillStyle = k; c.beginPath(); c.arc(cx, cy, r + 4, 0, 7); c.fill(); }); // plain green where the white disc floats above
  const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.62, envMap, envMapIntensity: 0.4, ...o }), front = phys({ map, clearcoat: 0.15, clearcoatRoughness: 0.4 }), edge = phys({ color: "#2a7034", envMapIntensity: 0.7 }), back = phys({ color: "#2a7034" }), white = phys({ color: "#e9e9e6", roughness: 0.45, envMapIntensity: 0.6 });
  const cut = (pts, depth, face, flat) => { // a flat shape with thickness: artwork in front, plain green behind
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 3, curveSegments: 1 }), lid = geo.groups[0], half = lid.count / 2, uv = geo.attributes.uv; geo.clearGroups(); geo.addGroup(lid.start, half, 2); geo.addGroup(lid.start + half, half, 0); geo.addGroup(lid.count, geo.attributes.position.count - lid.count, 1);
    if (!flat) for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * w) / h); return new THREE.Mesh(geo, [face, edge, back]);
  };
  // rosette: the drawn outline where it is visible, and the same wave continued where the ribbons used to cover it
  const polar = outline.map(([x, y]) => ({ a: Math.atan2(cy - y, x - cx) / deg, x, y })), ros = polar.filter((p) => p.a > -31 || p.a < -147).map((p) => [p.a < -140 ? p.a + 360 : p.a, p.x, p.y]);
  for (let a = -146; a <= -32; a += 1.5) { const q = 257 + 11 * Math.cos(((a + 146) / 28.75) * Math.PI * 2); ros.push([a + 360, cx + q * Math.cos(a * deg), cy - q * Math.sin(a * deg)]); }
  const rosette = cut(ros.sort((a, b) => a[0] - b[0]).map(([, x, y]) => U(x, y)), 0.03, phys({ map: under, clearcoat: 0.15, clearcoatRoughness: 0.4 })); g.add(rosette);
  // ribbons: outline up to where they went under the rosette, then on up behind it
  const cloth = (x0, x1) => phys({ color: "#fff", roughness: 0.72, map: paint(512, 64, (c) => { const k = c.createLinearGradient(0, 0, 512, 0); [[0, "#3e8a41"], [0.35, "#41883f"], [0.62, "#377a3a"], [1, "#22572f"]].forEach(([p, v]) => k.addColorStop(p, v)); c.fillStyle = k; c.fillRect(0, 0, 512, 64); }) });
  const ribbon = (keep, tops, x0, x1) => { const pts = [...outline.filter(keep).map(([x, y]) => U(x, y)), ...tops.map(([x, y]) => U(x, y))], m = cut(pts, 0.016, cloth(), true), uv = m.geometry.attributes.uv, p = m.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) * w - x0) / (x1 - x0), 0.5); const hinge = new THREE.Group(), px = (x0 + x1) / 2 / w, py = (h - 430) / w; m.geometry.translate(-px, -py, 0); hinge.position.set(px, py, -0.03); hinge.add(m); g.add(hinge); return hinge; };
  const lo = outline.findIndex(([x, y]) => x < 120 && y > 446), L = (p) => { const i = outline.indexOf(p); return i >= lo && p[0] < 250 && p[1] > 446; }, right = (p) => p[0] > 293 && p[1] > 446 && Math.atan2(cy - p[1], p[0] - cx) / deg < -49.5;
  const left = ribbon(L, [[236, 440], [170, 400], [118, 428]], 8, 250), rite = ribbon(right, [[424, 428], [372, 400], [304, 440]], 292, 533);
  const dr = (r - 2) / w, dome = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 0.012, 128, 1), [white, front, white]), uv = dome.geometry.attributes.uv, pos = dome.geometry.attributes.position; // the white centre
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + pos.getX(i) * w) / w, 1 - (cy + pos.getZ(i) * w) / h); dome.rotation.x = Math.PI / 2; dome.position.set(cx / w, (h - cy) / w, 0.042); g.add(dome);
  const f = frame(scene, g), P = { r: rosette.position.clone(), d: dome.position.clone(), l: left.position.clone(), e: rite.position.clone() };
  return { scene, elevation: 4 * deg, distance: DISTANCE, still: { size: 1.2125, x: -0.0003, y: -0.009 },
    pose(s, cam) {
      const h = s.h, t = s.time * BEAT; s.lx ??= 0; s.ly ??= 0; s.lx += (s.sx - s.lx) * 0.05; s.ly += (s.sy - s.ly) * 0.05; const x = s.sx + 0.5 * Math.sin(t) * h, y = s.sy + 0.4 * Math.cos(t) * h; f.set(s, (0.12 * s.sx + 0.1 * Math.sin(t)) * h + (s.free ? Math.PI * 2 * h : 0)); f.tilt.rotation.x = (-0.24 * s.sy + 0.06 * Math.cos(t)) * h; // in 3D mode a click also spins it once
      if (!s.free) { cam.wide = lerp(1, (0.585 * cam.share) / 0.54, h); cam.centre = h; const c = (s.kind === "card" ? 0.15 : 0.02) * h; cam.look.y += c; cam.pos.y += c; } // straight in, no drifting aside
      const dx = 0.012 * x * h, dy = (0.02 + 0.012 * y) * h, dz = 0.2 * h; rosette.position.set(P.r.x + dx, P.r.y + dy, P.r.z + dz); dome.position.set(P.d.x + dx, P.d.y + dy, P.d.z + dz); // green and white move as one piece
      left.position.set(P.l.x - 0.02 * h, P.l.y - 0.03 * h, P.l.z - 0.12 * h); rite.position.set(P.e.x + 0.02 * h, P.e.y - 0.03 * h, P.e.z - 0.16 * h); left.rotation.z = (-0.16 - 0.16 * s.lx + 0.05 * Math.sin(t - 0.9)) * h; rite.rotation.z = (0.16 - 0.16 * s.lx + 0.05 * Math.sin(t - 0.6)) * h; left.rotation.x = rite.rotation.x = (0.14 * s.ly + 0.07 * Math.sin(t - 1.2)) * h;
    } };
}
