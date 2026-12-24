// Winepopper, gold: outline measured on the site's own picture (640 px, y down); the mark is the engraved logo.
// Hover: a finger-press on the button, and gas shoots out of the small hole beside the needle's point.
import * as THREE from "three";
import { DISTANCE, deg, frame, frost, grain, lathe, lerp, loadImage, paint, puff, random, studioLook, texture } from "../kit.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), envMap = scene.environment, g = new THREE.Group(), Y0 = 640, add = (geo, m, to = g) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
  const gold = new THREE.MeshPhysicalMaterial({ color: "#d3913f", metalness: 0.92, roughness: 0.64, normalMap: frost(16), envMap, envMapIntensity: 1.05 }); gold.normalScale.set(0.36, 0.36); // matte, bead-blasted
  const rubber = new THREE.MeshPhysicalMaterial({ color: "#161616", roughness: 0.72, sheen: 0.3, sheenColor: "#444", envMap, envMapIntensity: 0.6 }), dark = new THREE.MeshPhysicalMaterial({ color: "#3b3b3d", metalness: 1, roughness: 0.32, envMap }), needle = new THREE.MeshPhysicalMaterial({ color: "#c4c4c6", metalness: 1, roughness: 0.18, envMap }), hole = new THREE.MeshBasicMaterial({ color: "#050505" });
  const button = add(lathe([[0, 12], [10, 12.5], [15, 14.5], [17, 18], [17, 60]], Y0, 64), rubber);
  add(lathe([[17.4, 48], [17.4, 46], [39, 46], [43.5, 47.5], [45, 51], [45, 64.5], [44, 66], [45, 67.5], [45, 220.5], [44, 221.5], [45, 222.5], [45.4, 300], [45.5, 372], [44.8, 381], [42, 388], [36, 393], [27, 396.5], [20, 398.5], [18.5, 401]], Y0, 128), gold);
  add(lathe([[18.5, 400], [17, 401], [17, 419], [15, 421.5], [6, 423], [3.4, 423]], Y0, 64), dark);
  { // a hollow needle, cut at a slant like the real one, with the gas hole just above the point
    const n = new THREE.CylinderGeometry(3.2, 3.2, 209, 28, 40), p = n.attributes.position; n.translate(0, Y0 - (423 + 632) / 2, 0); for (let i = 0; i < p.count; i++) { const y = p.getY(i), cut = Y0 - 632 + (p.getX(i) + 3.2) * 2.9; if (y < cut) p.setY(i, cut); } n.computeVertexNormals(); add(n, needle);
    const o = add(new THREE.CircleGeometry(1.75, 24), hole); o.scale.y = 1.9; o.position.set(3.22, Y0 - 598, 0); o.rotation.y = Math.PI / 2; const rim = add(new THREE.TorusGeometry(1.85, 0.32, 8, 24), dark); rim.scale.y = 1.9; rim.position.copy(o.position); rim.rotation.y = Math.PI / 2;
  }
  const im = await loadImage(base + "images/3d/lab/wp-mark.webp"), t = paint(256, 300, (x) => { x.translate(128, 150); x.rotate(Math.PI / 2); x.drawImage(im, -150, -128, 300, 256); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#e6e2dc"; x.fillRect(0, 0, 256, 300); }), arc = 32 / 45;
  add(new THREE.CylinderGeometry(45.06, 45.06, 37, 32, 1, true, -arc / 2, arc), new THREE.MeshPhysicalMaterial({ map: t, transparent: true, metalness: 0.55, roughness: 0.4, envMap, polygonOffset: true, polygonOffsetFactor: -2 })).position.y = Y0 - 142.5;
  const f = frame(scene, g), rnd = random(9);
  const N = 150, gas = Array.from({ length: N }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); p.userData = { o: i / N, a: (rnd() - 0.5) * 0.3, v: 0.8 + rnd() * 0.45, s: 0.75 + rnd() * 0.6, w: rnd() * 6 }; g.add(p); return p; });
  const jet = [[0, 1], [0.7, 0.55]].map(([turn, k]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ map: paint(256, 64, (x) => { for (let i = 0; i < 256; i++) { const q = i / 256, w = 3 + 27 * q, y = x.createLinearGradient(0, 32 - w, 0, 32 + w), a = (1 - q) ** 1.3 * Math.min(1, q * 40); y.addColorStop(0, "rgba(255,255,255,0)"); y.addColorStop(0.5, `rgba(255,255,255,${a})`); y.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = y; x.fillRect(i, 32 - w, 1, 2 * w); } }), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(3.6, Y0 - 598, 0); m.rotation.x = turn; m.userData.k = k; g.add(m); return m; });
  const HOLD = 0.28; // one quick press: a quarter of a second of gas, then nothing
  return { scene, loop: 0, blur: 4, tap: "shot", elevation: 6 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.0374, x: -0.0002, y: 0.0106 },
    pose(s, cam) {
      const h = s.h, wait = 0.55, t = s.free ? (s.shot >= 0 ? s.shot : 9) : Math.max(0, s.on - wait), on = s.free || s.on > wait, S = THREE.MathUtils.smoothstep, down = on ? Math.min(1, t / 0.04) * (1 - S(t, HOLD, HOLD + 0.12)) : 0, blow = on ? S(t, 0.03, 0.05) * (1 - S(t, HOLD - 0.03, HOLD + 0.03)) : 0, shake = blow * h;
      f.set(s, -0.35 * h + 0.2 * s.sx * h); button.position.y = -19 * down * h; f.tilt.rotation.set(0, 0, 0.2 * h + 0.05 * blow * h + 0.004 * Math.sin(t * 95) * shake); f.tilt.position.set(-0.03 * blow * h, -0.02 * down * h, 0); // the kick of the gas
      jet.forEach((m) => { m.scale.set(300 * (0.9 + 0.1 * Math.sin(t * 70)), 46, 1); m.material.opacity = h * blow * m.userData.k * (0.85 + 0.15 * Math.sin(t * 83)); });
      gas.forEach((p) => { const u = p.userData, born = 0.03 + u.o * (HOLD - 0.03), a = (t - born) / 0.42; if (!on || a <= 0 || a >= 1) { p.material.opacity = 0; return; } // fast out of the hole, then it slows, billows and fades
        const d = 430 * u.v * (1 - Math.exp(-5.5 * a)), y = Math.sin(u.a) * d + 60 * a * a + Math.sin(a * 5 + u.w) * 15 * a; p.position.set(4 + Math.cos(u.a) * d, Y0 - 598 + y, Math.sin(u.w) * d * 0.17); p.scale.setScalar((8 + 165 * a ** 0.9) * u.s); p.material.opacity = h * 0.62 * Math.pow(1 - a, 1.3) * Math.min(1, a * 14); });
      const z = s.free ? 1.06 : Math.min(0.92, (0.76 * cam.share) / 0.54), y = s.free ? -0.1 : s.kind === "card" ? 0.06 : -0.02, x = s.free ? 0.1 : 0.16; cam.wide = lerp(1, z, h); cam.look.y += y * h; cam.pos.y += y * h; cam.look.x += x * h; cam.pos.x += x * h;
    } };
}
