// "This is our ice" thermos (Rogers): outline measured on images/ice-cover.png (picture pixels, y down).
// Hover: the cap screws off and floats aside, the bottle leans over, and there is crushed rink ice inside, with cold mist.
import * as THREE from "three";
import { BEAT, DISTANCE, deg, frame, frost, grain, lathe, lerp, loadImage, paint, part, puff, random, studioLook } from "../kit.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), envMap = scene.environment, Y0 = 1259, g = new THREE.Group(), cap = new THREE.Group(), body = new THREE.Group(); g.add(body, cap);
  const coat = (o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: "#141416", roughness: 0.82, roughnessMap: grain(), normalMap: frost(6), sheen: 0.35, sheenColor: "#3a3d44", sheenRoughness: 0.8, envMap, envMapIntensity: 0.75, ...o }); m.normalScale.set(0.2, 0.2); return m; };
  const matte = coat(), steel = new THREE.MeshPhysicalMaterial({ color: "#e4e4e6", metalness: 1, roughness: 0.1, envMap, envMapIntensity: 1.25 }), brushed = new THREE.MeshPhysicalMaterial({ color: "#dfe5ea", metalness: 0.8, roughness: 0.35, emissive: "#9fb6c6", emissiveIntensity: 0.05, envMap, side: THREE.DoubleSide });
  const add = (to, geo, m) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
  add(cap, lathe([[0, 224], [150, 224], [184, 226], [205, 233], [219, 245], [226, 262], [229, 285], [229, 438], [228.4, 441], [205, 441]], Y0), matte); add(cap, lathe([[0, 220.5], [160, 220.5], [166, 222.5], [167, 225]], Y0), steel);
  add(body, lathe([[228.2, 440.5], [230.2, 443], [231.4, 449], [231.6, 458], [231.2, 467], [230, 472.5], [229.4, 474]], Y0), steel); add(body, lathe([[250, 1150], [249.5, 1166], [246, 1182], [238, 1196], [224, 1210], [200, 1232], [160, 1246], [110, 1254], [0, 1258]], Y0), matte);
  add(body, lathe([[229.4, 473.8], [232.5, 475.5], [234.4, 478], [235.05, 480.5]], Y0), matte);
  const ims = await Promise.all(["this", "our", "ice"].map((w) => loadImage(`${base}images/3d/lab/ice-${w}.webp`))), rT = 235.05, rB = 250, top = 480, bot = 1150, W = 3072, k = W / (Math.PI * (rT + rB)), H = Math.round((bot - top) * k);
  const print = paint(W, H, (x) => { x.fillStyle = "#121213"; x.fillRect(0, 0, W, H); [[777, 983, 584, 647], [689, 1071, 668, 862], [743, 1018, 873, 1061]].forEach(([l, r, t, b], i) => x.drawImage(ims[i], W / 2 + (l - 885) * k, (t - top) * k, (r - l) * k, (b - t) * k)); });
  add(body, new THREE.CylinderGeometry(rT, rB, bot - top, 160, 1, true, -Math.PI, Math.PI * 2), coat({ map: print, color: "#ffffff" })).position.y = Y0 - (top + bot) / 2;
  const f = frame(scene, g);

  // what the cap hides: threaded steel neck, the inside of the flask, ice
  const inside = new THREE.Group(); body.add(inside);
  add(inside, lathe([[202, 356], [207, 357], [209, 361], [209, 372], [213, 376], [213, 384], [209, 388], [209, 398], [213, 402], [213, 410], [209, 414], [209, 441], [228, 441]], Y0), steel);
  add(inside, new THREE.LatheGeometry([[202, 356], [198, 366], [196, 460], [192, 760], [0, 765]].map(([r, y]) => new THREE.Vector2(r, Y0 - y)), 96), brushed);
  const ice = new THREE.MeshPhysicalMaterial({ color: "#ffffff", emissive: "#a9d3ee", emissiveIntensity: 0.05, transmission: 0.82, thickness: 30, ior: 1.31, roughness: 0.16, attenuationColor: new THREE.Color("#d9ebf5"), attenuationDistance: 90, envMap, envMapIntensity: 1.7, clearcoat: 0.5, clearcoatRoughness: 0.12, flatShading: true });
  const tone = new THREE.Color(), snow = new THREE.MeshPhysicalMaterial({ color: "#d3dfe8", emissive: "#cfe6f5", emissiveIntensity: 0.05, roughness: 0.75, envMap, envMapIntensity: 0.6, flatShading: true }), rnd = random(23), at0 = new THREE.Object3D();
  const chip = (n) => { const geo = new THREE.IcosahedronGeometry(1, n ? 1 : 0), p = geo.attributes.position, sx = 0.75 + rnd() * 0.5, sy = 0.5 + rnd() * 0.45, seen = new Map(); for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(3)).join(); if (!seen.has(key)) seen.set(key, 0.66 + rnd() * 0.5); const w = seen.get(key); p.setXYZ(i, p.getX(i) * w * sx, p.getY(i) * w * sy, p.getZ(i) * w); } geo.computeVertexNormals(); return geo; };
  // scraped off a community rink: broken chips on a bed of snow, heaped to the rim
  const heap = (r) => 372 + 52 * (r / 190) ** 2, spread = (geo, m, n, lo, hi, deep) => { const o = new THREE.InstancedMesh(geo, m, n); for (let i = 0; i < n; i++) { const r = 180 * Math.sqrt(rnd()), a = rnd() * Math.PI * 2, k = lo + (hi - lo) * rnd() ** 1.8; const low = rnd(); at0.position.set(Math.cos(a) * r, Y0 - heap(r) - low * deep, Math.sin(a) * r); o.setColorAt(i, tone.setRGB(1 - 0.45 * low, 1 - 0.38 * low, 1 - 0.32 * low)); at0.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); at0.scale.setScalar(Math.min(k, 200 - r + 6)); at0.updateMatrix(); o.setMatrixAt(i, at0.matrix); } o.frustumCulled = false; inside.add(o); };
  for (let i = 0; i < 6; i++) spread(chip(i % 2), ice, 46, 13, 36, 30); for (let i = 0; i < 3; i++) spread(chip(1), snow, 34, 9, 22, 14); for (let i = 0; i < 3; i++) spread(chip(0), ice, 150, 5, 13, 26); for (let i = 0; i < 2; i++) spread(chip(0), snow, 420, 2, 6, 6);
  { const p = new THREE.RingGeometry(0.5, 195, 72, 26), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getY(i); q.setXYZ(i, x, Y0 - heap(Math.hypot(x, z)) - 22 + rnd() * 8, z); } p.computeVertexNormals(); const m = snow.clone(); m.side = THREE.DoubleSide; add(inside, p, m); }
  // cold mist: spills over the rim and sinks
  const mist = Array.from({ length: 16 }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); p.userData = { a: (i / 16) * Math.PI * 2 + rnd(), o: rnd(), s: 0.8 + rnd() * 0.6 }; g.add(p); return p; });
  inside.visible = false; const capY = Y0 - 441, at = new THREE.Vector3(), eye = new THREE.Vector3(), axis = new THREE.Vector3(), from = new THREE.Vector3(), V = new THREE.Vector3();

  return { scene, elevation: 14 * deg, distance: DISTANCE, exposure: look.exposure, paper: true, still: { size: 1.1678, x: -0.0002, y: -0.0017 },
    pose(s, cam) {
      const h = s.h, un = part(h, 0, 0.45), up = part(h, 0.08, 0.75), away = part(h, 0.35, 1), t = s.time, dive = s.free ? 0 : part(h, 0.42, 1); f.set(s, 0.1 * s.sx * h); inside.visible = h > 0.01;
      f.tilt.rotation.set(0.5 * away + 0.04 * s.sy * h, 0, 0.1 * away);
      cap.rotation.set(-0.42 * away, un * 5, -0.5 * away, "ZXY"); // screws off, then hangs in the air beside the bottle
      const bob = Math.sin(t * BEAT) * 8 * away; at.set(0, capY, 0).applyEuler(cap.rotation); cap.position.set((s.free ? 150 : 420) * away - at.x, capY + 46 * un + (s.free ? 235 : 420) * up + bob - at.y, -170 * away - at.z);
      mist.forEach((p) => { const u = p.userData, life = (t * 0.25 + u.o) % 1, r = 150 + 170 * life; p.position.set(Math.cos(u.a) * r, Y0 - 372 + 46 * Math.sin(life * 2.2) - 210 * life * life, Math.sin(u.a) * r); p.scale.setScalar((150 + 190 * life) * u.s); p.material.opacity = (s.free ? 0.34 : 0.34 - 0.2 * dive) * away * Math.sin(Math.PI * Math.min(1, life * 1.05)); });
      if (s.free) { cam.wide = lerp(1, 1.3, away); cam.look.y += 0.22 * away; cam.pos.y += 0.22 * away; return; }
      f.holder.updateMatrixWorld(true); eye.set(0, Y0 - (s.kind === "card" ? 700 : 690), 0); body.localToWorld(eye); eye.y += s.kind === "card" ? 0.05 : 0.01; axis.set(0, 1, 0).transformDirection(body.matrixWorld); // hover: all the way in, looking down on the ice
      const d = (2 * 214 * f.unit * (s.kind === "card" ? 2.8 : 2.3)) / (2 * cam.half); from.copy(axis).multiplyScalar(0.42).add(V.set(0, 0.0, 0.8)).normalize(); cam.look.lerp(eye, dive); cam.pos.lerp(from.multiplyScalar(d).add(eye), dive); cam.centre = dive;
    } };
}
