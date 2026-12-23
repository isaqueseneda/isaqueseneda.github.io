// The MEGA TABLE site on a MacBook Pro 16 (model: jackbaeten, CC BY 4.0). Hover: the camera dives into the page.
import * as THREE from "three";
import { DISTANCE, deg, frame, frost, loadImage, loadModel, studioLook, surface, texture } from "../kit.js";
import { fly, screenOf } from "./screens.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env, { studio: { cam: 2.5, floor: 1.5 } }), [model, im] = await Promise.all([loadModel(base + "images/3d/lab/macbook.glb"), loadImage(base + "images/3d/lab/megatable-screen.webp")]);
  const done = new Map(); let screen; const page = texture(im); page.anisotropy = 16;
  model.traverse((n) => {
    if (!n.isMesh) return; const m = n.material; if (m.name === "sfCQkHOWyrsLmor") { screen = n; n.material = new THREE.MeshBasicMaterial({ map: page, toneMapped: false }); return; }
    if (done.has(m)) return void (n.material = done.get(m)); const lum = (m.color.r + m.color.g + m.color.b) / 3;
    const metal = !m.map && !m.transparent && (lum >= 0.3 || (lum >= 0.12 && m.roughness >= 0.1)); // silver becomes space black
    const p = metal ? surface(m, { color: "#65666b", metalness: 1, roughness: 0.38, frost: 0.25, frostRepeat: 5, envMapIntensity: 1.1 }) : m; done.set(m, p); n.material = p;
  });
  const f = frame(scene, model), scr = screenOf(screen, f);
  return { scene, elevation: 12 * deg, distance: DISTANCE, exposure: look.exposure, alive: false, still: { size: 1.6077, x: -0.0004, y: -0.0712 },
    pose(s, cam) { const h = s.h * f.facing(s); f.set(s); fly(cam, scr, h, { u: 0.3, v: 0.45, show: 0.56, tall: 0.7, fit: "fill", wide: 1.9, sx: s.sx, sy: s.sy, lift: -0.1 }); } };
}
