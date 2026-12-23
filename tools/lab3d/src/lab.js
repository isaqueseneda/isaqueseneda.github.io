// The 3D lab: every [data-lab] element on the page (homepage cards, project heroes, the small About thumbs).
// This file is the only one that loads with the page. It keeps the still picture on screen, and fetches the 3D engine and
// then each object only when it is about to be needed. The still leaves when the first 3D frame is ready, never before.
//
//   card, mini: hover plays the object's own little scene; dragging spins it on its vertical axis; leaving puts it back
//   hero:       the same scene, and dragging turns it any way round, as far as you like
//   touch:      the card in the middle of the screen plays; a sideways swipe spins, up and down still scrolls the page
const media = (q) => window.matchMedia(q);
const calm = media("(prefers-reduced-motion: reduce)"), mouse = media("(hover: hover) and (pointer: fine)");
const saver = () => !!(navigator.connection && navigator.connection.saveData);
const base = new URL("../../", import.meta.url).href; // the site's root
const TAU = Math.PI * 2;

const all = new Set();
let quality = 1, slow = 0, quick = 0; // drops in steps when frames come late, so weak phones and busy computers stay smooth
let stage = null, stagePromise = null, raf = 0, last = 0, busy = false;

const getStage = () => (stagePromise ||= import("./stage.js").then((m) => (stage = m.createStage(base))).catch((e) => { stagePromise = null; throw e; }));

class Exhibit {
  constructor(el) {
    this.el = el; this.name = el.dataset.lab; this.kind = el.dataset.labKind || (el.classList.contains("cover") ? "hero" : el.classList.contains("cv-thumb") ? "mini" : "card");
    this.still = el.querySelector(".lab-still"); this.free = this.kind === "hero";
    this.s = { h: 0, vh: 0, on: 0, yaw: 0, q: null, time: 0, px: 0, py: 0, sx: 0, sy: 0, free: this.free, kind: this.kind, held: false };
    this.want = false; this.over = false; this.spin = 0; this.tilt = 0; this.near = false; this.state = "still"; this.dirty = true; this.home = true;
    this.listen(); all.add(this);
  }
  listen() {
    const el = this.el; let id = null, x = 0, y = 0, t = 0, far = 0;
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { this.over = true; this.s.held = false; this.home = true; this.play(true); this.fetch(true); } });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { this.over = false; if (id === null) this.leave(); } });
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) { this.play(true); this.fetch(true); } });
    el.addEventListener("blur", () => { if (!this.over) this.leave(); });
    el.addEventListener("dragstart", (e) => e.preventDefault()); // a link must not be picked up: that would also swap the cursor
    el.addEventListener("pointerdown", (e) => { if (id !== null || e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; t = e.timeStamp; far = 0; this.spin = this.tilt = 0; if (e.pointerType !== "mouse") this.fetch(true); });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") { const r = el.getBoundingClientRect(); this.s.px = ((e.clientX - r.left) / r.width) * 2 - 1; this.s.py = 1 - ((e.clientY - r.top) / r.height) * 2; wake(); }
      if (e.pointerId !== id) return;
      const dx = e.clientX - x, dy = e.clientY - y, was = far, dt = Math.max(8, e.timeStamp - t) / 1000;
      far += Math.abs(dx) + (this.free ? Math.abs(dy) : 0); if (far < 6) { return; }
      if (was < 6) { try { el.setPointerCapture(id); } catch {} this.home = false; this.s.held = this.dragging = true; }
      x = e.clientX; y = e.clientY; t = e.timeStamp;
      const k = this.free ? 4.4 / Math.max(260, Math.min(innerWidth, innerHeight)) : 5.5 / Math.max(240, el.clientWidth);
      this.turn(dx * k, this.free ? dy * k : 0); this.spin += ((dx * k) / dt - this.spin) * 0.4; this.tilt += (((this.free ? dy : 0) * k) / dt - this.tilt) * 0.4;
    });
    const up = (e) => {
      if (e.pointerId !== id) return; id = null; this.dragging = false; if (e.timeStamp - t > 90 || calm.matches) this.spin = this.tilt = 0;
      if (far >= 6) { const stop = (c) => { c.preventDefault(); c.stopPropagation(); }; el.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener("click", stop, true), 60); }
      else if (e.type === "pointerup" && this.free && e.pointerType !== "mouse") { this.home = true; this.s.held = false; this.play(!this.want); } // a tap plays the scene on a hero
      if (!this.over && e.pointerType === "mouse") this.leave(); wake();
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  turn(dx, dy) { if (this.free && stage) stage.turn(this.s, dx, dy); else this.s.yaw += dx; this.dirty = true; wake(); }
  play(on) { this.want = on && !calm.matches; wake(); }
  leave() { this.want = false; if (!this.free) { this.home = true; this.s.held = false; } wake(); }

  fetch(now) { // load this object: at once when touched, otherwise when its turn comes
    if (this.state !== "still" || (saver() && !now)) return this.job;
    this.state = "loading"; const go = async () => {
      const st = await getStage(); await st.load(this.name); this.mount(st); await st.ready(this); this.state = "live"; this.dirty = true; wake();
    };
    return (this.job = go().catch((e) => { this.state = "failed"; console.warn("3D", this.name, e); }));
  }
  mount() {
    const c = (this.canvas = document.createElement("canvas")); c.className = "lab-canvas"; c.setAttribute("aria-hidden", "true"); this.el.prepend(c); this.ctx = c.getContext("2d"); this.measure();
    new ResizeObserver(() => { this.measure(); wake(); }).observe(this.el);
  }
  measure() { // the 3D object goes exactly where the still picture is
    const e = this.el, w = e.clientWidth, h = e.clientHeight; if (!w || !h) return;
    const o = e.getBoundingClientRect(), b = this.still.getBoundingClientRect(), z = o.width / (e.offsetWidth || o.width) || 1, nw = this.still.naturalWidth || 1, nh = this.still.naturalHeight || 1;
    const sh = Math.min(b.height / z, ((b.width / z) * nh) / nw); // object-fit: contain
    const g = (this.margin = this.kind === "mini" ? Math.ceil(Math.max(0, (sh - h) / 2)) : 0); // a small thumb may stand a little taller than its box; the margin closes when the camera moves in
    const r = Math.min(devicePixelRatio || 1, this.kind === "mini" ? 3 : 2), W = w + 2 * g, H = h + 2 * g;
    Object.assign(this.canvas.style, { left: -g + "px", top: -g + "px", width: W + "px", height: H + "px" });
    this.view = { w: W, h: H, r, sh, cx: (b.left + b.width / 2 - o.left) / z - e.clientLeft + g, cy: (b.top + b.height / 2 - o.top) / z - e.clientTop + g };
    this.dirty = true; // the canvas itself is only resized when it is painted again, so it never goes blank
  }
  step(dt) { // true while something still moves
    const s = this.s, target = this.want ? 1 : 0; let moving = false;
    if (Math.abs(target - s.h) > 1e-4 || Math.abs(s.vh) > 1e-4) { // a soft spring without overshoot
      const k = 5.2, a = k * k * (target - s.h) - 2 * k * s.vh; s.vh += a * dt; s.h += s.vh * dt; if (Math.abs(target - s.h) < 1e-3 && Math.abs(s.vh) < 1e-3) { s.h = target; s.vh = 0; } moving = true;
    }
    s.on = this.want ? s.on + dt : s.h > 0 ? s.on + dt : 0; s.time += dt;
    const e = 1 - Math.exp(-7 * dt), tx = this.want ? s.px : 0, ty = this.want ? s.py : 0;
    if (Math.abs(tx - s.sx) + Math.abs(ty - s.sy) > 1e-3) { s.sx += (tx - s.sx) * e; s.sy += (ty - s.sy) * e; moving = true; }
    if (this.home) moving = stage.goHome(s, dt) || moving;
    else if (!this.dragging && Math.abs(this.spin) + Math.abs(this.tilt) > 0.02) { this.turn(this.spin * dt, this.tilt * dt); const f = Math.exp(-2.4 * dt); this.spin *= f; this.tilt *= f; moving = true; }
    return moving;
  }
  paint() { const v = this.view, c = this.canvas; if (!v) return; const k = Math.max(0.75, v.r * quality), cw = Math.round(v.w * k), ch = Math.round(v.h * k); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } if (this.margin) c.style.clipPath = `inset(${(this.margin * Math.min(1, Math.max(0, this.s.h) * 3)).toFixed(1)}px)`; stage.draw(this); this.dirty = false; if (!this.shown) { this.shown = true; this.el.classList.add("lab-live"); } }
}

function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
function frame(now) {
  raf = 0; const gap = last ? now - last : 0, dt = last ? Math.min(0.05, gap / 1000) : 1 / 60; last = now;
  if (gap > 30 && gap < 1500) { if (++slow > 7 && quality > 0.4) { quality = Math.max(0.4, quality * 0.75); slow = 0; quick = 0; all.forEach((x) => (x.dirty = true)); } } else if (gap) { slow = Math.max(0, slow - 0.5); if (++quick > 600 && quality < 1) { quality = Math.min(1, quality / 0.85); quick = 0; } } let more = false;
  for (const x of all) {
    if (x.state !== "live" || !x.near) continue;
    const moving = x.step(dt), alive = x.s.h > 0 && stage.alive(x.name);
    if (moving || alive || x.dirty) x.paint(); more = more || moving || alive;
  }
  if (more) raf = requestAnimationFrame(frame);
  else if (quality < 1) { clearTimeout(rest); rest = setTimeout(sharpen, 400); }
}
let rest = 0;
function sharpen() { if (raf) return; const q = quality; quality = 1; for (const x of all) if (x.state === "live" && x.near && x.canvas.width < Math.round(x.view.w * x.view.r) - 2) x.paint(); quality = q; } // at rest there is time for one full-size picture

// One object at a time, the one nearest the middle of the screen first, so the page itself never waits.
async function queue() {
  if (busy || saver() || calm.matches) return; busy = true;
  for (;;) {
    const mid = innerHeight / 2, dist = (x) => { const r = x.el.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - mid); };
    const next = [...all].filter((x) => x.state === "still" && x.soon && x.kind !== "mini").sort((a, b) => dist(a) - dist(b))[0]; if (!next) break;
    for (let i = 0; i < 12 && [...all].some((x) => x.want && x.state === "live" && (x.s.h < 0.98 || mouse.matches)); i++) await new Promise((r) => setTimeout(r, 200)); // never load while something is playing under the pointer
    await next.fetch(); await new Promise((r) => ("requestIdleCallback" in window ? requestIdleCallback(r, { timeout: 300 }) : setTimeout(r, 60)));
  }
  busy = false;
}

let settle = 0;
function centre() { // touch screens have no hover: the card in the middle of the screen plays
  if (mouse.matches || calm.matches) return; const mid = innerHeight / 2; let best = null, d0 = innerHeight * 0.3;
  for (const x of all) { if (x.kind !== "card") continue; const r = x.el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid) + Math.abs(r.left + r.width / 2 - innerWidth / 2) * 0.2; if (d < d0) { d0 = d; best = x; } }
  for (const x of all) if (x.kind === "card" && x.want !== (x === best)) x === best ? x.play(true) : x.leave();
}

export function setupLab(root = document) {
  const els = [...root.querySelectorAll("[data-lab]")].filter((e) => !e.dataset.labReady && e.querySelector(".lab-still")); if (!els.length) return;
  const near = new IntersectionObserver((es) => es.forEach((e) => { const x = e.target.lab; x.near = e.isIntersecting; if (x.near) { x.dirty = true; wake(); } }), { rootMargin: "80px" });
  const soon = new IntersectionObserver((es) => { es.forEach((e) => (e.target.lab.soon = e.isIntersecting)); if (loaded) queue(); }, { rootMargin: mouse.matches ? "60% 0px" : "25% 0px" });
  let loaded = false; els.forEach((el) => { el.dataset.labReady = "1"; el.lab = new Exhibit(el); near.observe(el); soon.observe(el); });
  const start = () => { loaded = true; setTimeout(queue, 150); centre(); };
  document.readyState === "complete" ? start() : addEventListener("load", start, { once: true });
  addEventListener("scroll", () => { clearTimeout(settle); settle = setTimeout(centre, 140); }, { passive: true });
  const repaint = () => { all.forEach((x) => (x.dirty = true)); wake(); setTimeout(() => { all.forEach((x) => (x.dirty = true)); wake(); }, 350); };
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); new MutationObserver(repaint).observe(document.body, { attributes: true, attributeFilter: ["class"] });
}
export { all as exhibits, getStage };
setupLab();
