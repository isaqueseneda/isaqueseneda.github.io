// MY-SIG and MY-Hangs on the iPhone of the My Hangs film, now with the Apple mark on its back.
// Hover: the phone leans back and the camera glides in low over the screen with a wide lens.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createPhone, PHONE_MM as M } from "./iphone-model.js";
import { contShape } from "./outline.js";
import { DISTANCE, apple, deg, frame, frost, lerp, loadImage, studioLook } from "../kit.js";

function statusBar(c, ink) { // iOS status bar, in points, as drawn for the film
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  c.font = '600 17px Inter, -apple-system, "SF Pro Text", system-ui, sans-serif'; c.textAlign = "center"; c.fillStyle = c.strokeStyle = ink; c.fillText("9:41", 54, 35.5);
  [4, 6.2, 8.5, 11].forEach((h, i) => { rr(300 + i * 4.6, 35.5 - h, 3.2, h, 1); c.fill(); });
  c.lineWidth = 2.1; [10.4, 6.6].forEach((r) => { c.beginPath(); c.arc(332, 35.5, r, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke(); }); c.beginPath(); c.moveTo(332, 35.5); c.arc(332, 35.5, 3.6, -Math.PI * 0.75, -Math.PI * 0.25); c.fill();
  c.globalAlpha = 0.4; c.lineWidth = 1; rr(347.5, 24.5, 24.5, 12, 3.8); c.stroke(); rr(373.3, 28.3, 1.6, 4.4, 0.8); c.fill(); c.globalAlpha = 1; rr(349.5, 26.5, 18, 8, 2.2); c.fill();
}

async function phone({ renderer, env, base }, { file, bar, still, focus }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), envTex = scene.environment, [im, mark] = await Promise.all([loadImage(`${base}images/3d/lab/${file}`), apple(15, 0.05)]);
  const ph = createPhone({ THREE, RoundedBoxGeometry, envTex, finish: "black", screenW: 884, screenH: 1917 }), c = ph.screenCtx, W = 884, H = 1917, { model, materials: { bandMat } } = ph;
  c.fillStyle = bar ? "#f8fafc" : "#fff"; c.fillRect(0, 0, W, H); const k = W / 393;
  if (bar) { c.drawImage(im, 0, 59 * k, W, (im.height * W) / im.width); c.save(); c.scale(k, k); statusBar(c, "#0f172a"); c.fillStyle = "#0f172a"; c.beginPath(); c.roundRect(393 / 2 - 67, 839, 134, 5, 2.5); c.fill(); c.restore(); } else { const z = Math.max(W / im.width, H / im.height); c.drawImage(im, (W - im.width * z) / 2, 0, im.width * z, im.height * z); }
  ph.screenTexture.needsUpdate = true;
  const phys = (o) => new THREE.MeshPhysicalMaterial({ envMap: envTex, ...o }), glassy = (m, n, r) => { m.normalMap = frost(r); m.normalScale.set(n, n); return m; };
  Object.assign(ph.materials.coatMat, { envMapIntensity: 0.1, specularIntensity: 0.35, roughness: 0.12 }); Object.assign(bandMat, { roughness: 0.2, envMapIntensity: 2 });
  model.traverse((n) => { if (n.isMesh && Array.isArray(n.material)) n.material = [glassy(phys({ color: "#3a3b3f", roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.6 }), 0.35, 0.05), n.material[1]]; });
  // back: camera plateau with three lenses, flash and sensor; and the Apple mark, polished on the matte glass
  const plate = glassy(phys({ color: "#3c3d41", roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 0.8 }), 0.08, 0.05), ring = phys({ color: "#6a6b70", metalness: 1, roughness: 0.22, envMapIntensity: 0.9 }), lens = phys({ color: "#07080b", roughness: 0.06, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.2 }), flash = phys({ color: "#e9e2cf", roughness: 0.4 });
  const P = 36, back = -M.D / 2, cx = M.W / 2 - 4.2 - P / 2, cy = M.H / 2 - 4.2 - P / 2, add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); model.add(o); return o; };
  add(new THREE.ExtrudeGeometry(contShape(THREE, P - 0.7, P - 0.7, 7.2, 0.6, 32), { depth: 0.6, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.35, bevelSegments: 4, curveSegments: 1 }), plate, cx, cy, back - 0.05).rotation.y = Math.PI;
  const cyl = (r, h, m, x, y, z) => add(new THREE.CylinderGeometry(r, r, h, 48).rotateX(Math.PI / 2), m, x, y, z), face = back - 1.25;
  [[-8.6, 8.6], [-8.6, -8.6], [8.6, 0]].forEach(([x, y]) => { cyl(7.1, 1.6, ring, cx - x, cy + y, face - 0.8); cyl(5.6, 0.4, lens, cx - x, cy + y, face - 1.65); }); cyl(2, 0.5, flash, cx - 8.6, cy + 11.2, face - 0.25); cyl(2, 0.5, lens, cx - 8.6, cy - 11.2, face - 0.25);
  add(mark, phys({ color: "#a3a5ab", metalness: 1, roughness: 0.16, envMapIntensity: 1.5 }), 0, 4, back - 0.03).rotation.y = Math.PI;
  ph.screenTexture.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  const f = frame(scene, ph.group), lean = f.tilt;
  return {
    scene, photo: { lens: 0.007, screens: true }, elevation: 6 * deg, distance: DISTANCE, exposure: look.exposure, alive: false, loop: 0, face: true, still,
    pose(s, cam) {
      const h = s.h * f.facing(s); f.set(s); lean.rotation.set(-0.5 * h + s.sy * 0.05 * h, (0.08 + s.sx * 0.1) * h, -0.24 * h);
      cam.pos.lerp(new THREE.Vector3(0.02 + s.sx * 0.08, -0.42, 1.28), h); cam.look.lerp(new THREE.Vector3(focus[0] + s.sx * 0.06, focus[1] + s.sy * 0.05, 0), h); cam.wide = lerp(1, Math.min(2.6, 0.6 / cam.half), h); cam.centre = h;
    },
  };
}
export const mysig = { build: (k) => phone(k, { file: "mysig-screen.webp", still: { size: 1.0679, x: -0.0004, y: -0.008 }, focus: [-0.14, -0.02] }) };
export const myhangs = { build: (k) => phone(k, { file: "myhangs-screen.webp", bar: true, still: { size: 1.0679, x: -0.0004, y: -0.008 }, focus: [-0.14, -0.02] }) };
