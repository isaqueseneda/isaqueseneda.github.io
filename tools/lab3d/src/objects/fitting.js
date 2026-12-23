// The wire and brass fitting (Erasmus). Hover: a steady full turn around its brass foot.
import * as THREE from "three";
import { DISTANCE, deg, frame, loadModel, studioLook } from "../kit.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), model = await loadModel(base + "images/3d/lab/fitting.glb"), f = frame(scene, model, { foot: 0.32 });
  return { scene, loop: 1, finish: true, elevation: 8 * deg, distance: DISTANCE, exposure: look.exposure, still: { size: 1.0514, x: -0.0003, y: 0.0136 },
    pose(s) { const full = Math.PI * 2, a = s.a || 0, dt = Math.min(0.05, s.time - (s.t0 ?? s.time)); s.t0 = s.time; // one round a second while pointed at, then finishes the round
      if (!s.held) s.a = s.vh < 0 || s.h < 0.02 ? (a % full) + (((full - (a % full)) % full) * (1 - Math.exp(-4 * dt))) : a + full * dt * s.h; if (s.h === 0) s.a = 0; f.set(s, s.a); } };
}
