// 3D mode on a project page. Loaded by the first click or drag (see clips.js). The object turns on its upright axis, as far as you like;
// a click makes it do its thing: the lid comes off, the door opens, the gas goes. A frame is drawn only while something moves.
import { createStage, files } from "./stage.js";
const base = new URL("../../", import.meta.url).href, BUDGET = 2.4e6; // most pixels per frame, whatever the screen
let stage = null;
export const ahead = (name) => files(name, base); // clips.js calls this once the page's own clip is in, so a click opens the 3D without a wait
export async function activate(el, step = () => {}, open = false) {
  step(0.12); stage ||= createStage(base); step(0.3); const name = el.dataset.lab, o = await stage.load(name), picture = () => { const l = [...el.querySelectorAll(".lab-still")]; return l.find((i) => i.getClientRects().length) || l[0]; }; if (name === "fridge") o.paper = true; step(0.75);
  const c = document.createElement("canvas"); c.className = "lab-canvas"; c.setAttribute("aria-hidden", "true"); el.prepend(c);
  const s = { h: 0, vh: 0, on: 0, yaw: 0, q: null, time: 0.6, px: 0, py: 0, sx: 0, sy: 0, g: 1, free: true, kind: "hero", held: true }, x = { el, name, canvas: c, ctx: c.getContext("2d"), s, view: null }; let raf = 0, last = 0, quality = 1, slow = 0, spin = 0, held = false, home = false, goal = o.tap === "shot" ? 1 : 0, seen = true, sharp = 0, closed = false;
  if (open && o.tap !== "shot") { goal = 1; s.h = 1; s.on = 1.8; } // it is open already on the page
  const measure = () => { const still = picture(), w = el.clientWidth, h = el.clientHeight, a = el.getBoundingClientRect(), b = still.getBoundingClientRect(); if (!w || !h) return; x.view = { w, h, r: Math.min(devicePixelRatio || 1, 2, Math.sqrt(BUDGET / (w * h))), sh: Math.min(b.height, (b.width * (still.naturalHeight || 1)) / (still.naturalWidth || 1)), cx: b.left + b.width / 2 - a.left - el.clientLeft, cy: b.top + b.height / 2 - a.top - el.clientTop }; Object.assign(c.style, { left: 0, top: 0, width: w + "px", height: h + "px" }); };
  const paint = (q) => { const v = x.view, k = Math.max(0.6, v.r * q), w = Math.round(v.w * k), h = Math.round(v.h * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } stage.draw(x); };
  const frame = (now) => {
    raf = 0; if (closed) return; const gap = last ? now - last : 16, dt = Math.min(0.05, gap / 1000); last = now; let move = held;
    if (gap > 26 && gap < 1000) { if (++slow > 5 && quality > 0.45) { quality *= 0.78; slow = 0; } } else slow = Math.max(0, slow - 0.4);
    if (o.loop && goal && !o.tap && seen) move = true; // a class playing, buttons being pressed, mist: it goes on while open
    s.time += dt; s.on = goal || s.h > 0 ? s.on + dt : 0; if (s.shot !== undefined && s.shot < 1.2) { s.shot += dt; move = true; }
    if (Math.abs(goal - s.h) > 1e-4 || Math.abs(s.vh) > 1e-4) { const a = 27 * (goal - s.h) - 10.4 * s.vh; s.vh += a * dt; s.h += s.vh * dt; if (Math.abs(goal - s.h) < 1e-3 && Math.abs(s.vh) < 8e-3) { s.h = goal; s.vh = 0; } move = true; }
    if (home) { const to = Math.round(s.yaw / (2 * Math.PI)) * 2 * Math.PI; s.yaw += (to - s.yaw) * (1 - Math.exp(-6 * dt)); if (Math.abs(to - s.yaw) < 0.002) { s.yaw = 0; home = false; } move = true; } // a screen turns to face you first
    if (!held && Math.abs(spin) > 0.02) { s.yaw += spin * dt; spin *= Math.exp(-2.2 * dt); move = true; }
    paint(quality); clearTimeout(sharp); if (move) raf = requestAnimationFrame(frame); else if (quality < 1) sharp = setTimeout(() => !raf && !closed && paint(1), 200); // once it stands still there is time for one full picture
  }, wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const perPixel = () => 5 / Math.max(320, Math.min(el.clientWidth, 900));
  const act = () => { if (o.tap === "shot") s.shot = s.h > 0.9 ? 0 : -0.45; else if (o.tap === "spin") spin = 26; else { goal = goal ? 0 : 1; s.held = !!goal; if (goal && o.face) { home = true; spin = 0; } } wake(); };
  const key = (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { spin = k * 2.4; wake(); e.preventDefault(); } };
  measure(); await stage.ready(x); step(0.95); paint(1); el.classList.add("lab-under"); step(1); el.addEventListener("keydown", key); const tab = el.getAttribute("tabindex"); el.tabIndex = 0; el.focus({ preventScroll: true });
  const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); }); io.observe(el);
  const ro = new ResizeObserver(() => { measure(); wake(); }), mo = new MutationObserver(() => { wake(); setTimeout(wake, 350); }); ro.observe(el); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); mo.observe(document.body, { attributes: true, attributeFilter: ["class"] }); wake();
  return { state: s, act, tap: o.tap, show() { spin = 13.8; wake(); }, turn(dx) { s.yaw += dx * perPixel(); wake(); }, hold() { held = true; home = false; spin = 0; wake(); }, move(dx, dt) { const d = dx * perPixel(); s.yaw += d; spin += (d / dt - spin) * 0.4; wake(); }, release(threw) { held = false; if (!threw) spin = 0; wake(); }, async close() { held = false; spin = 0; home = true; wake(); for (let t = 0; t < 1500 && (home || s.vh); t += 30) await new Promise((r) => setTimeout(r, 30)); closed = true; cancelAnimationFrame(raf); clearTimeout(sharp); ro.disconnect(); mo.disconnect(); io.disconnect(); el.removeEventListener("keydown", key); tab === null ? el.removeAttribute("tabindex") : el.setAttribute("tabindex", tab); el.classList.remove("lab-under"); c.remove(); } };
}
