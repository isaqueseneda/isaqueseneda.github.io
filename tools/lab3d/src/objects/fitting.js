// The wire and brass fitting (Erasmus). Hover: it spins fast around its brass foot.
import * as THREE from "three";
import { DISTANCE, clamp01, deg, frame, loadModel, studioLook } from "../kit.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), model = await loadModel(base + "images/3d/lab/fitting.glb"), f = frame(scene, model, { foot: 0.32 });
  return { scene, loop: 1, finish: true, blur: 8, tap: "spin", elevation: 8 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.0514, x: -0.0003, y: 0.0136 },
    pose(s) { // four rounds a second while pointed at; let go, it slows down and stops exactly where it started
      const full = Math.PI * 2, top = 4 * full, dt = Math.min(0.05, s.time - (s.t0 ?? s.time)); s.t0 = s.time;
      if (s.vh < -1e-6 || (s.end && s.h > 0 && s.vh <= 0)) {
        if (!s.end) { const v = Math.max(4, top * s.h), a = (s.a || 0) % full, rem = full - a, goal = (v * 1.35) / 3, d = rem + full * Math.max(0, Math.round((goal - rem) / full)); s.end = { a, d, T: Math.min(1.7, (3 * d) / v), t: 0 }; }
        s.end.t += dt; s.a = s.end.a + s.end.d * (1 - (1 - clamp01(s.end.t / s.end.T)) ** 3);
      } else if (s.h === 0) { s.a = 0; s.end = null; } else { s.end = null; s.a = (s.a || 0) + top * dt * s.h; }
      f.set(s, s.a);
    } };
}
