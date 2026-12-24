// Dev only: plays an object's scene frame by frame and hands over pictures with exact transparency. Used by render.mjs.
import { createStage } from "./stage.js";
const FPS = 60; let stage;
export const START = 1.8, OUT = 1.8; // seconds: opening, and closing again
const fresh = (kind) => ({ h: 0, vh: 0, on: 0, yaw: 0, q: null, time: 0, px: 0, py: 0, sx: 0, sy: 0, free: false, kind, held: false });
function step(s, want, dt) { const k = 5.2, a = k * k * ((want ? 1 : 0) - s.h) - 2 * k * s.vh; s.vh += a * dt; s.h += s.vh * dt; if (Math.abs((want ? 1 : 0) - s.h) < 1e-3 && Math.abs(s.vh) < 8e-3) { s.h = want ? 1 : 0; s.vh = 0; } s.on = want || s.h > 0 ? s.on + dt : 0; s.time += dt; }
export async function prepare(name, job) {
  stage ||= createStage(new URL("../../../", import.meta.url).href, true); const o = await stage.load(name); const solid = ["macbook", "mysig", "myhangs", "feedpeek", "fitting", "vibe", "guapore", "shieldfont"].includes(name); o.paper = !solid; const { w, h, r, over, kind, k, cy, fit } = job, loop = o.loop ?? 4, frames = Math.round((START + loop + OUT) * FPS), W = Math.round((w * r) / 2) * 2, H = Math.round((h * r) / 2) * 2;
  const make = (bg) => { const el = document.createElement("div"); el.style.background = bg; document.body.append(el); const c = document.createElement("canvas"); c.width = W * over; c.height = H * over; return { el, name, canvas: c, ctx: c.getContext("2d"), view: { w, h, r: r * over, sh: h * k, cx: w / 2, cy: h * cy, fit } }; };
  const a = make("#ffffff"), b = make("#000000"), small = document.createElement("canvas"); small.width = W; small.height = H; const x = small.getContext("2d", { willReadFrequently: !!job.cpu }); x.imageSmoothingQuality = "high"; let s = fresh(kind), at = 0;
  const read = (v) => { v.s = s; stage.draw(v); x.globalCompositeOperation = "copy"; x.drawImage(v.canvas, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; };
  const shot = () => { if (solid) { x.globalCompositeOperation = "copy"; const Q = read(b); for (let i = 0; i < Q.length; i += 4) { const k = Q[i + 3]; if (k < 255) { Q[i] = (Q[i] * k) / 255; Q[i + 1] = (Q[i + 1] * k) / 255; Q[i + 2] = (Q[i + 2] * k) / 255; } } return Q; } const P = read(a), Q = read(b); for (let i = 0; i < P.length; i += 4) Q[i + 3] = 255 - Math.max(0, Math.min(P[i] - Q[i], P[i + 1] - Q[i + 1], P[i + 2] - Q[i + 2])); return Q; }; // colour already multiplied by transparency
  let taken = true; const n = o.blur || 1, blurred = () => { taken = true; // fast things: several moments inside one frame, averaged, as a film camera does
    if (n === 1) return shot(); const sum = new Uint16Array(W * H * 4); let out; for (let j = 0; j < n; j++) { step(s, at < (START + loop) * FPS, 0.6 / FPS / n); out = shot(); for (let i = 0; i < sum.length; i++) sum[i] += out[i]; } for (let i = 0; i < sum.length; i++) out[i] = Math.round(sum[i] / n); step(s, at < (START + loop) * FPS, 0.4 / FPS); return out; };
  return { frames, loop, finish: !!o.finish, W, H, shot: () => (s.h === 0 && !at ? shot() : blurred()), next() { at++; if (n === 1 || !taken) step(s, at < (START + loop) * FPS, 1 / FPS); taken = false; }, reset() { s = fresh(kind); at = 0; taken = true; } };
}
