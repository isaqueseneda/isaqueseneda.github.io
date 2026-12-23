// Winepopper, gold: outline measured on the site's own picture (640 px, y down); the mark is the engraved logo.
// Hover: a finger-press on the button, and gas shoots out of the small hole beside the needle's point.
import * as THREE from "three";
import { DISTANCE, deg, frame, frost, grain, lathe, lerp, loadImage, paint, puff, random, studioLook, texture } from "../kit.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), envMap = scene.environment, g = new THREE.Group(), Y0 = 640, add = (geo, m, to = g) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
  const gold = new THREE.MeshPhysicalMaterial({ color: "#d99a50", metalness: 0.92, roughness: 0.52, roughnessMap: grain(), normalMap: frost(9), envMap, envMapIntensity: 1.15 }); gold.normalScale.set(0.22, 0.22);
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
  const gas = Array.from({ length: 46 }, () => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); p.userData = { o: rnd(), a: (rnd() - 0.5) * 0.34, v: 0.75 + rnd() * 0.5, s: 0.7 + rnd() * 0.7, w: rnd() * 6 }; g.add(p); return p; });
  const LOOP = 2.6;
  return { scene, elevation: 6 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.0374, x: -0.0002, y: 0.0106 },
    pose(s, cam) {
      const h = s.h, t = Math.max(0, s.on - 0.45) % LOOP, down = s.on > 0.45 ? Math.min(1, t / 0.09) * (1 - THREE.MathUtils.smoothstep(t, 1.05, 1.25)) : 0; f.set(s, -0.35 * h + 0.2 * s.sx * h);
      button.position.y = -19 * down * h; f.tilt.rotation.set(0, 0, 0.2 * h); f.tilt.position.y = -6 * down * h;
      gas.forEach((p) => { const u = p.userData, born = 0.08 + u.o * 0.95, a = (t - born) / 0.85; if (s.on < 0.45 || a <= 0 || a >= 1) { p.material.opacity = 0; return; } // fast out of the hole, then it slows, spreads and fades
        const d = 200 * u.v * (1 - Math.exp(-3.4 * a)), y = Math.sin(u.a) * d + 26 * a * a + Math.sin(a * 5 + u.w) * 7 * a; p.position.set(4 + Math.cos(u.a) * d, Y0 - 598 + y, Math.sin(u.w) * d * 0.16); p.scale.setScalar((7 + 92 * a) * u.s); p.material.opacity = h * 0.85 * Math.pow(1 - a, 1.4) * Math.min(1, a * 12); });
      cam.wide = lerp(1, 1.04, h);
    } };
}
