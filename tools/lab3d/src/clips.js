// The moving objects on the site. This small file is all that loads with a page: every [data-lab] element shows a still picture, and
// on hover plays a short clip rendered beforehand from the 3D object (tools/lab3d/render.mjs). No 3D engine runs for that.
// On a project page, a click or a sideways drag loads the engine (lab.js) and hands the object over.
//
//   a clip = opening (START), a loop that repeats while pointed at, closing (OUT); all in one file with a transparent background
//   touch  = the card in the middle of the screen plays by itself
import CLIPS from "./clips.json"; import { drag } from "./drag.js"; import { lines, room } from "./lines.js";
const START = 1.8, media = (q) => window.matchMedia(q), calm = media("(prefers-reduced-motion: reduce)"), mouse = media("(hover: hover) and (pointer: fine)");
const saver = () => !!(navigator.connection && navigator.connection.saveData), base = new URL("../../", import.meta.url).href;
const safari = /apple/i.test(navigator.vendor || ""), ext = safari ? "mov" : "webm"; // Safari and all iPhone browsers want HEVC for transparent video, the others VP9
// What an opened object still does to suit the width of its card (w and h: card and clip, in pixels). render.mjs draws for the narrowest, 333 px.
const toEdge = (w, h, e, c, top) => `translateY(${Math.max(0, e.clientHeight - top - h)}px)`; // on phones the project page is taller than the clip: down to the bottom edge
const FIT = {
  shieldfont: (w, h, e, c, top) => { const { x, y, s } = room(w, h, c, top, e.clientHeight); return `translate(${x}px, ${y}px) scale(${s})`; }, // room for the lines YOU READ and AI READS (lines.js)
  boringphone: toEdge, barstamp: toEdge, barbadge: toEdge,
  guapore: (w, h) => `translate(${0.03 * h + Math.max(0, w - 340) * 0.08}px, ${-0.08 * h}px) scale(${Math.min(1.2, Math.max(1, (w - 30) / (0.8 * h)))})`, // a little to the right, and closer where there is room
  feedpeek: (w, h, e) => (e.querySelector(".thumbtagcontainer")?.offsetHeight > 70 ? `translateY(${-0.115 * h}px)` : `translateY(${-0.035 * h}px) scale(1.09)`), // two rows of tags: the port stays above them. Elsewhere its top edge stays out of the title
};
const all = new Set(), files = new Map(), wait = (ms) => new Promise((r) => setTimeout(r, ms));

// how far open the scene is after t seconds (the same soft spring the renderer uses), and the reverse
const K = 5.2, opened = (t) => 1 - (1 + K * t) * Math.exp(-K * t), when = (h) => { let a = 0, b = START; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; opened(m) < h ? (a = m) : (b = m); } return a; };
const get = (file) => { if (!files.has(file)) files.set(file, fetch(file).then((r) => { if (!r.ok) throw new Error(r.status + " " + file); return r.blob(); }).then((b) => URL.createObjectURL(b.type ? b : new Blob([b], { type: safari ? "video/mp4" : "video/webm" }))).catch((e) => { files.delete(file); throw e; })); return files.get(file); };

class Clip {
  constructor(el) {
    this.el = el; this.name = el.dataset.lab; this.kind = el.classList.contains("cover") ? "hero" : el.classList.contains("cv-thumb") ? "mini" : "card"; 
    this.want = false; this.phase = "still"; this.live = false; all.add(this);
    el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && this.play(true)); el.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && this.play(false));
    el.addEventListener("focus", () => el.matches(":focus-visible") && this.play(true)); el.addEventListener("blur", () => this.play(false)); el.addEventListener("dragstart", (e) => e.preventDefault());
    if (this.kind === "hero") offer(this);
  }
  get still() { const l = [...this.el.querySelectorAll(".lab-still")]; return l.find((i) => i.getClientRects().length) || l[0]; } // ShieldFont has two, one per theme
  spec() { const c = CLIPS[this.name], s = this.shape(); return (document.documentElement.classList.contains("dark-mode") && c[Object.keys(c).find((k) => c[k] === s) + "Dark"]) || s; }
  shape() { // the clip made for this shape: narrow cards have their own where the picture would not fit
    const c = CLIPS[this.name], w = this.el.clientWidth, h = this.el.clientHeight; if (this.kind === "mini") return c.mini; if (w / h < 1.05 && c.tall) return c.tall; return this.kind === "hero" && w > 700 ? c.hero : c.card || c.hero;
  }
  load() { const s = this.spec(); if (!s) return Promise.reject(new Error("no clip")); this.c = s; return get(`${base}images/3d/clips/${s.file}.${ext}?${s.v}`); }
  make(url) { const v = document.createElement("video"); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; v.disablePictureInPicture = true; v.disableRemotePlayback = true; v.tabIndex = -1; v.setAttribute("aria-hidden", "true"); v.className = "lab-canvas lab-clip"; v.src = url; v.style.opacity = 0; this.el.prepend(v); return v; }
  place() { // the object in the clip goes exactly over the object in the still picture
    const e = this.el, c = this.c, o = e.getBoundingClientRect(), b = this.still.getBoundingClientRect(), z = o.width / (e.offsetWidth || o.width) || 1, sh = Math.min(b.height / z, ((b.width / z) * (this.still.naturalHeight || 1)) / (this.still.naturalWidth || 1)), h = sh / c.k, w = (h * c.w) / c.h;
    const x = (b.left + b.width / 2 - o.left) / z - e.clientLeft - w / 2, y = (b.top + b.height / 2 - o.top) / z - e.clientTop - h * c.cy; e.style.setProperty("--lab-m", Math.max(0, -y) + "px");
    if (FIT[this.name] && (this.kind === "card" || (["shieldfont", "boringphone", "barstamp", "barbadge"].includes(this.name) && this.kind === "hero"))) e.style.setProperty("--lab-fit", FIT[this.name](e.offsetWidth, h, e, c, y));
    if (this.name === "shieldfont" && this.kind !== "mini") lines(e, x + w / 2, y, h, c, this.kind);
    for (const v of [this.a, this.b]) if (v) Object.assign(v.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
  }
  play(on) { if (this.off) return; this.want = on && !calm.matches; if (this.want) this.run(); else this.stop(); }
  async run() {
    if (this.phase === "loading") return; if (this.phase === "in") return;
    if (this.phase === "out") { const h = 1 - opened(this.a.currentTime - START - this.c.loop); this.phase = "in"; return this.jump(when(Math.max(0, h))); }
    this.phase = "loading"; let url; try { url = await this.load(); } catch (e) { this.phase = "still"; return void console.warn("clip", this.name, e); }
    if (!this.want) return void (this.phase = "still"); if (this.a && this.url !== url) this.drop(); this.url = url; this.a ||= this.make(url); this.place(); this.watch ||= new ResizeObserver(() => this.a && this.place()); this.watch.observe(this.el);
    this.phase = "in"; try { if (this.a.currentTime > 0.01) this.a.currentTime = 0; await this.a.play(); } catch { this.phase = "still"; return; }
    this.shown(this.a, () => { if (this.phase === "still") return; this.a.style.opacity = 1; this.el.classList.add("lab-live"); }); this.el.classList.toggle("lab-on", this.want);
    if (this.c.loop && !this.c.finish) { this.b ||= this.make(url); this.b.currentTime = START; this.place(); } this.tick();
  }
  shown(v, f) { "requestVideoFrameCallback" in v ? v.requestVideoFrameCallback(f) : setTimeout(f, 60); }
  stop() {
    this.el.classList.remove("lab-on"); if (this.phase !== "in") return; const t = this.a.currentTime, end = START + this.c.loop; this.phase = "out"; this.a.play().catch(() => {});
    if (t < START - 0.02) this.jump(end + when(1 - opened(t))); else if (this.c.loop && !this.c.finish) this.jump(end); this.tick(); // otherwise the closing simply follows
  }
  jump(t) { // go to another moment, with a quick cross-fade over the step
    const v = this.a, g = (this.ghost ||= Object.assign(document.createElement("canvas"), { className: "lab-canvas lab-clip" })); this.el.classList.toggle("lab-on", this.want);
    try { g.width = v.videoWidth / 2; g.height = v.videoHeight / 2; g.getContext("2d").drawImage(v, 0, 0, g.width, g.height); g.style.cssText = v.style.cssText; g.style.transition = "none"; g.style.opacity = 1; v.after(g); } catch {}
    v.currentTime = Math.min(t, v.duration - 0.05); v.play().catch(() => {}); this.shown(v, () => { g.style.transition = "opacity .16s linear, clip-path .25s"; g.style.opacity = 0; setTimeout(() => g.style.opacity === "0" && g.remove(), 200); });
  }
  tick() {
    cancelAnimationFrame(this.raf); const f = () => {
      const v = this.a, c = this.c, end = START + c.loop; if (!v || this.phase === "still") return; const t = v.currentTime;
      if (this.phase === "in") {
        if (!c.loop) { if (t >= START - 0.03) { v.pause(); if (t > START + 0.05) v.currentTime = START; return; } } // stays open, nothing left to do
        else if (c.finish) { if (t >= end - 0.02) v.currentTime = START; }
        else if (t >= end - 0.03 && this.b && this.b.readyState > 2 && !this.swap) { this.swap = true; const n = this.b; n.play().then(() => this.shown(n, () => { n.style.opacity = 1; v.style.opacity = 0; v.pause(); v.currentTime = START; this.a = n; this.b = v; this.swap = false; if (this.phase === "still") this.rest(); })).catch(() => (this.swap = false)); } // the second copy is ready at the start of the loop: no gap
        else if (t >= end + 0.12 && !this.swap) v.currentTime = START;
      } else if (t >= v.duration - 0.04 || v.ended) return this.rest();
      this.raf = requestAnimationFrame(f);
    }; this.raf = requestAnimationFrame(f);
  }
  rest() { this.phase = "still"; this.el.classList.remove("lab-live", "lab-on"); for (const v of [this.a, this.b]) if (v) { v.pause(); v.style.opacity = 0; } if (this.a) this.a.currentTime = 0; if (this.want) this.run(); }
  drop() { cancelAnimationFrame(this.raf); this.el.querySelector(".lab-lines")?.remove(); for (const v of [this.a, this.b]) if (v) { v.pause(); v.removeAttribute("src"); v.load(); v.remove(); } this.ghost?.remove(); this.a = this.b = null; this.phase = "still"; this.el.classList.remove("lab-live", "lab-on"); }
}

/* 3D mode on a project page: a click or a sideways drag loads it. The click also does what the object does (open, pour, spin). */
function offer(x) {
  const el = x.el, node = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; if (tag === "button") n.type = "button"; return n; }, open = node("button", "lab-open", "Turn it in 3D"), lib = new URL("lab.js" + new URL(import.meta.url).search, import.meta.url).href; let busy = false, lab = null, act = false, turned = 0, held = false; el.append(open);
  const start = async () => {
    if (busy || lab) return; busy = true; const load = node("div", "lab-loading"), label = node("span", "", "Loading 3D"), bar = node("i", ""); load.setAttribute("role", "status"); load.append(label, bar); el.append(load); el.classList.add("lab-busy"); open.hidden = true;
    try { const m = await import(lib); lab = await m.activate(el, (k) => bar.style.setProperty("--k", k)); x.play(false); x.off = true; x.drop(); open.textContent = "Exit 3D"; el.classList.add("lab-3d", "lab-live"); if (act) lab.act(); else { lab.turn(turned); if (held) lab.hold(); } }
    catch (e) { console.warn("3D", e); label.textContent = "3D could not start here"; bar.remove(); await wait(2200); x.off = false; }
    load.remove(); el.classList.remove("lab-busy"); open.hidden = false; busy = false; act = false; turned = 0;
  };
  drag(el, { start() { held = true; lab ? lab.hold() : start(); }, move(dx, dt) { lab ? lab.move(dx, dt) : (turned += dx); }, end(threw) { held = false; lab?.release(threw); }, tap() { if (lab) lab.act(); else { act = true; start(); } } });
  el.addEventListener("pointerenter", () => import(lib).catch(() => {}), { once: true }); // fetch the engine while they look
  open.addEventListener("click", () => { if (lab) { lab.close(); lab = null; el.classList.remove("lab-3d"); open.textContent = "Turn it in 3D"; x.off = false; } else { act = true; start(); } });
}

let loading = false, settle = 0;
async function queue() { // fetch the clips one by one, nearest first, after the page itself is done
  if (loading || saver() || calm.matches) return; loading = true;
  for (;;) { const mid = innerHeight / 2, d = (x) => { const r = x.el.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - mid); }, next = [...all].filter((x) => x.near && !x.got && x.kind !== "mini").sort((a, b) => d(a) - d(b))[0]; if (!next) break; next.got = true; await next.load().catch(() => {}); }
  loading = false;
}
function centre() { // no hover on touch screens: what is in the middle of the screen plays
  if (mouse.matches || calm.matches || saver()) return; const mid = innerHeight / 2; let best = null, d0 = innerHeight * 0.32;
  for (const x of all) { if (x.kind === "mini" || x.off) continue; const r = x.el.getBoundingClientRect(), d = Math.max(0, x.kind === "hero" ? Math.abs(r.top + r.height / 2 - mid) * 0.6 : Math.abs(r.top + r.height / 2 - mid)) + Math.abs(r.left + r.width / 2 - innerWidth / 2) * 0.2; if (d < d0) { d0 = d; best = x; } }
  for (const x of all) if (x.kind !== "mini" && x.want !== (x === best)) x.play(x === best);
}
const els = [...document.querySelectorAll("[data-lab]")].filter((e) => CLIPS[e.dataset.lab] && e.querySelector(".lab-still"));
const near = new IntersectionObserver((es) => { es.forEach((e) => { const x = e.target.lab; x.near = e.isIntersecting; if (!x.near && x.want && !mouse.matches) x.play(false); }); if (ready) queue(); }, { rootMargin: "50% 0px" }); let ready = false;
els.forEach((el) => { el.lab = new Clip(el); near.observe(el); });
const begin = () => { ready = true; setTimeout(() => { queue(); centre(); }, 200); }; document.readyState === "complete" ? begin() : addEventListener("load", begin, { once: true });
new MutationObserver(() => { for (const x of all) if (x.c && !x.off && x.spec() !== x.c) { x.drop(); x.c = null; x.got = false; if (x.want) x.run(); } if (ready) queue(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); // the other theme may have its own clip
addEventListener("scroll", () => { clearTimeout(settle); settle = setTimeout(centre, 120); }, { passive: true });
