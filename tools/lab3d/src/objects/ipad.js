// Feed Peek on an iPad Pro (model: eltayerkebulan, CC BY 4.0). Hover: straight to the two buttons, which get pressed in turn.
import * as THREE from "three";
import { DISTANCE, apple, deg, frame, loadImage, loadModel, paint, restyle, studioLook } from "../kit.js";
import { fly, screenOf } from "./screens.js";
const BUTTONS = [{ y: 0.795, h: 0.064 }, { y: 0.887, h: 0.056 }], BX = 0.5, BW = 0.225;
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), [model, im, mark] = await Promise.all([loadModel(base + "images/3d/lab/ipad.glb"), loadImage(base + "images/3d/lab/feedpeek-screen.webp"), apple(1, 0.004)]);
  const W = 1201, H = 1727; let screen, ctx; const page = paint(W, H, (c) => { ctx = c; c.drawImage(im, 0, 0, W, H); }); page.anisotropy = 16;
  model.traverse((n) => { if (n.isMesh && /^Object_16_Material_17_0/.test(n.name)) screen = n; }); screen.material = new THREE.MeshBasicMaterial({ map: page, toneMapped: false });
  screen.add(new THREE.Mesh(screen.geometry, new THREE.MeshPhysicalMaterial({ color: "#000", roughness: 0.04, envMap: scene.environment, envMapIntensity: 0.1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
  restyle(model, [{ match: /\| Metal_4$/, color: "#9a9ca1", metalness: 1, roughness: 0.36, frost: 0.22, frostRepeat: 5, envMapIntensity: 1.1 }, { match: /\| Plastic$/, color: "#0c0c0d", metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }]);
  const stand = new THREE.Group(); model.rotation.x = -90 * deg; stand.add(model); const f = frame(scene, stand, { frontYaw: 180 }), scr = screenOf(screen, f);
  { // the mark on the back, in the middle
    f.pivot.quaternion.identity(); f.holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(stand), l = new THREE.Mesh(mark, new THREE.MeshPhysicalMaterial({ color: "#d6d7da", metalness: 1, roughness: 0.12, envMapIntensity: 1.5 })); l.scale.setScalar(0.21 * f.radius); l.position.set(0, 0, (b.max.z + 0.0012) * f.radius); f.pivot.add(l); f.back = l;
  }
  const glass = new Set(); model.traverse((n) => n.isMesh && !/^(Metal_[467]|Material_17)$/.test(n.material.name) && n.material.isMeshStandardMaterial && !n.material.transparent && glass.add(Object.assign(n.material, { envMap: scene.environment }))); for (const m of glass) m.userData.env = m.envMapIntensity; // the black border calms down as we come close
  const under = new THREE.DirectionalLight("#ffffff", 0); under.position.set(0.6, -3, 1.2); under.intensity = 9; scene.add(under); // lights the bottom edge, so the USB-C port reads
  let was = -1, clear = 0; // clear: the form rows above the last one fade out as we come close, so the card title has a calm background
  const press = (i, k) => { // redraw one button a little smaller, as if a finger pushed it
    const b = BUTTONS[i], x = (BX - BW / 2) * W, y = (b.y - b.h / 2) * H, w = BW * W, h = b.h * H, z = 1 - 0.09 * k; ctx.fillStyle = "#fff"; ctx.fillRect(x, y, w, h); ctx.drawImage(im, x, y, w, h, x + (w * (1 - z)) / 2, y + (h * (1 - z)) / 2, w * z, h * z);
  };
  return { scene, photo: { lens: 0.004, screens: true }, loop: 2.4, face: true, elevation: 6 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.1345, x: -0.0005, y: -0.0262 },
    pose(s, cam) {
      const h = s.h * f.facing(s); f.set(s); for (const m of glass) m.envMapIntensity = m.userData.env * (1 - 0.85 * h); fly(cam, scr, h, { u: 0.5, v: 0.835, show: 0.3, tall: 0.3, wide: 1.5, sx: s.sx, sy: s.sy, lift: -1.25 }); cam.shift = [0, (s.kind === "card" ? 0.005 : 0.02) * h]; // the port stays above the card's tags
      const c = Math.round(24 * Math.min(1, Math.max(0, h * 2 - 0.6))) / 24; if (c !== clear) { clear = c; ctx.drawImage(im, 0, 0, W, H); ctx.fillStyle = `rgba(255,255,255,${c})`; ctx.fillRect(0, 0, W, 0.676 * H); page.needsUpdate = true; was = -1; }
      const t = s.h > 0.9 ? (s.on - 0.7) % 2.4 : -1, k = (a) => Math.max(0, 1 - Math.abs(t - a) / 0.16), now = t < 0 ? 0 : Math.round(k(0.6) * 20) + 100 * Math.round(k(1.7) * 20); if (now !== was) { press(0, t < 0 ? 0 : k(0.6)); press(1, t < 0 ? 0 : k(1.7)); page.needsUpdate = true; was = now; }
    } };
}
