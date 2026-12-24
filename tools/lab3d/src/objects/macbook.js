// The MEGA TABLE site on a MacBook Pro 16 (model: jackbaeten, CC BY 4.0). Hover: the camera comes in on the screen, opens the course view and lands in the middle of a class.
import * as THREE from "three";
import { DISTANCE, clamp01, deg, ease, frame, frost, loadImage, loadModel, studioLook, paint, surface } from "../kit.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { fly, screenOf } from "./screens.js";
const BTN = { x: 0.136, y: 0.643, w: 0.139, h: 0.043 }; // the green button on the home page, as shares of the picture
export async function build({ env, base }) {
  const scene = new THREE.Scene(), more = Promise.all(["megatable-class.webp", "megatable-class-dark.webp", "megatable-screen-dark.webp", "megatable-lesson.webp"].map((n) => loadImage(base + "images/3d/lab/" + n))), look = studioLook(scene, env, { studio: { cam: 2.5, floor: 1.5 } }), [model, im] = await Promise.all([loadModel(base + "images/3d/lab/macbook.glb"), loadImage(base + "images/3d/lab/megatable-screen.webp")]);
  const done = new Map(); let screen; let ctx; const W = im.width, H = im.height, page = paint(W, H, (c) => { ctx = c; c.drawImage(im, 0, 0); }); page.anisotropy = 16; const [classLight, classDark, homeDark, lesson] = await more, night = () => document.documentElement.classList.contains("dark-mode"); // the laptop follows the theme of the page
  model.traverse((n) => {
    if (!n.isMesh) return; const m = n.material; if (m.name === "sfCQkHOWyrsLmor") { screen = n; n.material = new THREE.MeshBasicMaterial({ map: page, toneMapped: false }); return; }
    if (done.has(m)) return void (n.material = done.get(m)); const lum = (m.color.r + m.color.g + m.color.b) / 3;
    const metal = !m.map && !m.transparent && (lum >= 0.3 || (lum >= 0.12 && m.roughness >= 0.1)); // silver becomes space black
    const p = metal ? surface(m, { color: "#65666b", metalness: 1, roughness: 0.38, frost: 0.25, frostRepeat: 5, envMapIntensity: 1.1 }) : m; done.set(m, p); n.material = p;
  });
  const f = frame(scene, model), scr = screenOf(screen, f), glowing = new THREE.RectAreaLight("#fff", 1.6, scr.width, scr.height); RectAreaLightUniformsLib.init(); // the screen lights the keyboard
  f.set({ yaw: 0, q: null }); f.pivot.updateWorldMatrix(true, false); { const c = scr.at(0.5, 0.5).addScaledVector(scr.normal, 0.004), m = new THREE.Matrix4().makeBasis(scr.right.clone().negate(), scr.up, scr.normal.clone().negate()); glowing.position.copy(f.pivot.worldToLocal(c)); glowing.quaternion.setFromRotationMatrix(m); f.pivot.add(glowing); }
  // the page: home, a press on "Explore Videos", then the course view with the class already running (ten pictures a second)
  const V = { x: 514.5 * (W / 1280), y: 224 * (W / 1280), w: 600 * (W / 1280), h: 337.5 * (W / 1280) }, FW = lesson.width / 5, FH = lesson.height / 8; let was = "";
  const show = (t, on) => { // t: seconds since the start; on: 0 home, 1 class
    const dark = night(), n = on > 0 ? (((Math.floor((t - 1.8) * 10 + 1e-4) % 40) + 40) % 40) : 0, press = on === 0 && t > 0.62 && t < 0.86 ? 1 : 0, key = [n, press, dark, Math.round(on * 24)].join(); if (key === was) return; was = key; ctx.globalAlpha = 1; ctx.drawImage(dark ? homeDark : im, 0, 0, W, H);
    if (press) { ctx.fillStyle = "rgba(0,40,10,.45)"; ctx.beginPath(); ctx.roundRect(BTN.x * W, BTN.y * H, BTN.w * W, BTN.h * H, 8); ctx.fill(); }
    if (on > 0) { const up = (1 - on) * H * 0.05; ctx.globalAlpha = on; ctx.drawImage(dark ? classDark : classLight, 0, up, W, H); ctx.save(); ctx.beginPath(); ctx.roundRect(V.x, V.y + up, V.w, V.h, 12); ctx.clip(); ctx.drawImage(lesson, (n % 5) * FW, Math.floor(n / 5) * FH, FW, FH, V.x, V.y + up, V.w, V.h); ctx.restore(); ctx.globalAlpha = 1; }
    glowing.intensity = dark ? 0.35 : 1.6; page.needsUpdate = true;
  };
  return { scene, photo: { lens: 0.0015, screens: true }, elevation: 12 * deg, distance: DISTANCE, exposure: look.exposure, loop: 4, face: true, still: { size: 1.6077, x: -0.0004, y: -0.0712 },
    pose(s, cam) { const h = s.h * f.facing(s); f.set(s); show(s.on, s.vh < -1e-4 || s.h === 0 ? ease((s.h - 0.35) / 0.4) * (s.on > 1 ? 1 : 0) : ease((s.on - 0.86) / 0.3)); fly(cam, scr, h, { u: 0.5, v: s.kind === "card" ? 0.5 : 0.47, show: { card: 1.42, tall: 1.3 }[s.kind] || 1.24, tall: 1.2, wide: 1.5, sx: s.sx, sy: s.sy, lift: -0.06 }); } };
}
