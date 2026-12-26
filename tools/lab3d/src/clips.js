// The moving objects on the site. This small file is all that loads with a page: every [data-lab] element shows a still picture, and
// on hover plays a short clip rendered beforehand from the 3D object (tools/lab3d/render.mjs). No 3D engine runs for that.
// On a project page, a click or a sideways drag loads the engine (lab.js) and hands the object over.
//
//   a clip = opening (START), a loop that repeats while pointed at, closing (OUT); all in one file with a transparent background
//   touch  = the card in the middle of the screen plays by itself
//
// Nobody waits for a movement: after the pictures, a tiny version of every card's clip ("quick") loads and is put ready in a paused video, so
// pointing at a card moves it at once. Then the sharp ones follow, nearest first; one that arrives while its card moves takes over at the same moment.
import CLIPS from "./clips.json"; import TURNS from "./turns.json"; import { drag } from "./drag.js"; import { film, films } from "./film.js";
const START = 1.8, TAP = 2, media = (q) => window.matchMedia(q), calm = media("(prefers-reduced-motion: reduce)"), mouse = media("(hover: hover) and (pointer: fine)");
const saver = () => !!(navigator.connection && navigator.connection.saveData), base = new URL("../../", import.meta.url).href;
const safari = /apple/i.test(navigator.vendor || ""), ext = films ? "bin" : safari ? "mov" : "webm"; // Safari and all iPhone browsers want HEVC for transparent video, the others VP9; phones get files of their own (film.js)
// What an opened object still does to suit the width of its card (w and h: card and clip, in pixels). render.mjs draws for the narrowest, 333 px.
const toEdge = (w, h, e, c, top) => `translateY(${Math.max(0, e.clientHeight - top - h)}px)`; // on phones the project page is taller than the clip: down to the bottom edge
const narrowCV = (w, h, H, top) => { // project page on phones, tablets and narrow windows: the name and the whole badge fit the width, the paper runs off the bottom
  const s = Math.min(1, w / (0.86 * h)); return `translate(${Math.min(0, w / 2 - 0.46 * h * s)}px, ${Math.max(0.14 * h - ((1 - s) * h) / 2, H - top - (h * (1 + s)) / 2)}px) scale(${s})`;
};
const FIT = {
  shieldfont: (w, h, e, c, top) => { const hero = c.file.endsWith("hero"), [mid, left, right] = hero ? [940, 585, 1224] : [880, 562, 1126], u = h / 800, s = Math.min(1, (w - 28) / ((right - left) * u)); return `translate(${Math.max(hero ? 0 : w / 2 - 32 - 0.34 * h, 0, 14 - w / 2 + (mid - left) * u * s)}px, ${Math.max(0, e.clientHeight - top - (h * (1 + s)) / 2)}px) scale(${s})`; }, // phones: smaller, so the curl and the dark card are both in view (left and right: their edges, in 1/800 of the clip's height)
  pringheels: (w, h, e, c) => (e.matches(".hero-3d") ? `scale(${Math.min(1, w / (1.4 * h * c.k))})` : "none"), // project page on a phone: the whole shoe fits the width
  boringphone: toEdge, macbook: (w, h, e, c, top) => (e.matches(".hero-3d") ? toEdge(w, h, e, c, top) : "none"), barstamp: toEdge, barbadge: (w, h, e, c, top) => (/card$/.test(c.file) && e.matches(".hero-3d") ? narrowCV(w, h, e.clientHeight, top) : /card$/.test(c.file) ? `translateY(${Math.max(0.14 * h, e.clientHeight - top - h)}px)` : toEdge(w, h, e, c, top)), // on a card the CV opens below the title
  guapore: (w, h) => `translate(${0.03 * h + Math.max(0, w - 340) * 0.08}px, ${-0.08 * h}px) scale(${Math.min(1.2, Math.max(1, (w - 30) / (0.8 * h)))})`, // a little to the right, and closer where there is room
  feedpeek: (w, h, e) => (e.querySelector(".thumbtagcontainer")?.offsetHeight > 70 ? `translateY(${-0.115 * h}px)` : `translateY(${-0.035 * h}px) scale(1.09)`), // two rows of tags: the port stays above them. Elsewhere its top edge stays out of the title
};
const log = (...x) => window.thumbLog?.(...x), WARM = 4; // log: a local test page can listen in. // WARM: sharp videos kept ready, for the cards around the mouse
const once = (el, ...names) => new Promise((r) => names.forEach((n) => el.addEventListener(n, r, { once: true })));
// In Low Power Mode Safari refuses to play a video nobody clicked on. Then the tiny clip is moved along by hand, picture by picture.
let byHand = false; const hands = new Map(), halt = (v) => { cancelAnimationFrame(hands.get(v)); hands.delete(v); v.pause(); };
const drive = (v) => {
  halt(v); let from = v.currentTime, since = performance.now(), set = from, rate = v.playbackRate || 1;
  const f = () => {
    if (!v.isConnected) return void hands.delete(v);
    if (!v.seeking) { const now = performance.now(); if (Math.abs(v.currentTime - set) > 0.02) { from = v.currentTime; since = now; } if (rate !== (v.playbackRate || 1)) { from = set; since = now; rate = v.playbackRate || 1; } v.currentTime = Math.min(from + ((now - since) / 1000) * rate, v.duration); set = v.currentTime; } // a difference: the player jumped to another moment
    hands.set(v, requestAnimationFrame(f));
  }; hands.set(v, requestAnimationFrame(f));
};
const start = async (v) => { if (byHand) return drive(v); try { await v.play(); } catch (e) { if (e.name !== "NotAllowedError") throw e; byHand = true; drive(v); } };
const all = new Set(), files = new Map(), wait = (ms) => new Promise((r) => setTimeout(r, ms));

// how far open the scene is after t seconds (the same soft spring the renderer uses), and the reverse
const K = 5.2, opened = (t) => 1 - (1 + K * t) * Math.exp(-K * t), when = (h) => { let a = 0, b = START; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; opened(m) < h ? (a = m) : (b = m); } return a; };
const get = (file) => { if (!files.has(file)) files.set(file, fetch(file).then((r) => { if (!r.ok) throw new Error(r.status + " " + file); return r.blob(); }).then((b) => URL.createObjectURL(b.type ? b : new Blob([b], { type: safari ? "video/mp4" : "video/webm" }))).catch((e) => { files.delete(file); throw e; })); return files.get(file); };

class Clip {
  constructor(el) {
    this.el = el; this.name = el.dataset.lab; this.kind = el.classList.contains("cover") ? "hero" : el.classList.contains("cv-thumb") ? "mini" : "card"; 
    this.want = false; this.phase = "still"; this.live = false; this.url = {}; this.got = {}; all.add(this);
    if (this.kind === "hero") return void offer(this); // project pages: only taps and drags
    el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && this.play(true)); el.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && this.play(false));
    el.addEventListener("focus", () => el.matches(":focus-visible") && this.play(true)); el.addEventListener("blur", () => this.play(false)); el.addEventListener("dragstart", (e) => e.preventDefault());
    if (mouse.matches && el.matches(":hover")) this.play(true); // the mouse was there before this file was
  }
  get still() { const l = [...this.el.querySelectorAll(".lab-still")]; return l.find((i) => i.getClientRects().length) || l[0]; } // ShieldFont has two, one per theme
  spec() { const c = CLIPS[this.name], s = this.shape(); return (document.documentElement.classList.contains("dark-mode") && c[Object.keys(c).find((k) => c[k] === s) + "Dark"]) || s; }
  shape() { // the clip made for this shape: narrow cards have their own where the picture would not fit
    const c = CLIPS[this.name], w = this.el.clientWidth, h = this.el.clientHeight; if (this.kind === "mini") return c.mini; if (w / h < 1.05 && c.tall) return c.tall; return this.kind === "hero" && w > (this.name === "barbadge" ? Math.max(700, 1.36 * h) : 700) ? c.hero : c.card || c.hero; // the wide CV needs 1.36 times its height, or the badge is cut off
  }
  get small() { return this.kind !== "mini" && !films; } // cards and project pages have a tiny version, except on phones: there one small file does it all
  async load(size = "fine") {
    if (films) size = "fine";
    const s = this.spec(); if (!s) throw new Error("no clip"); this.c = s; const dir = films ? "phone/" : size === "quick" ? "quick/" : /-(card|tall)$/.test(s.file) ? "light/" : "";
    const url = await get(`${base}images/3d/clips/${dir}${s.file}.${ext}?${s.v}`); if (this.spec() !== s || this.off) return url; if (!this.url[size]) { this.url[size] = url; if (this.kind !== "mini") log(size, { name: s.file }); }
    if (size === "quick") { if (!this.url.fine) this.q ||= this.make(url); } else warm(); return url;
  }
  warm() { if (this.url.fine && !this.f && !this.off) this.f = this.make(this.url.fine); if (films) this.prime(); }
  cool() { if (this.f && this.phase === "still") { this.free(this.f); this.f = null; } }
  free(v) { if (v) { halt(v); v.removeAttribute("src"); v.load(); v.remove(); } }
  make(url) { const v = films ? film(url) : document.createElement("video"); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; v.disablePictureInPicture = true; v.disableRemotePlayback = true; v.tabIndex = -1; v.setAttribute("aria-hidden", "true"); v.className = "lab-canvas lab-clip"; v.src = url; v.style.opacity = 0; const under = [...this.el.querySelectorAll(films ? "canvas.lab-clip[aria-hidden]" : "video.lab-clip")].at(-1); under ? under.after(v) : this.el.prepend(v); return v; }
  place() { // the object in the clip goes exactly over the object in the still picture
    const e = this.el, c = this.c, o = e.getBoundingClientRect(), b = this.still.getBoundingClientRect(), z = o.width / (e.offsetWidth || o.width) || 1, sh = Math.min(b.height / z, ((b.width / z) * (this.still.naturalHeight || 1)) / (this.still.naturalWidth || 1)), h = sh / c.k, w = (h * c.w) / c.h;
    const x = (b.left + b.width / 2 - o.left) / z - e.clientLeft - w / 2, y = (b.top + b.height / 2 - o.top) / z - e.clientTop - h * c.cy; e.style.setProperty("--lab-m", Math.max(0, -y) + "px"); e.style.setProperty("--lab-n", Math.max(0, y + h - e.clientHeight) + "px"); // what sticks out above and below
   
    if (FIT[this.name] && (this.kind === "card" || (["shieldfont", "boringphone", "macbook", "barstamp", "barbadge", "pringheels"].includes(this.name) && this.kind === "hero"))) e.style.setProperty("--lab-fit", FIT[this.name](e.offsetWidth, h, e, c, y));
    for (const v of [this.a, this.b, this.f]) if (v) Object.assign(v.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
  }
  freeze(t) { // the 3D mode lies over the clip: it waits at moment t (seconds), and freeze() without a moment lets it go on
    this.lock = t !== undefined; if (this.phase !== "in" || !this.a) return; if (this.lock) { if (!t) return; for (const v of [this.a, this.b]) if (v) halt(v); this.a.currentTime = t; } else if (this.c.loop || this.a.currentTime < START - 0.05) start(this.a).catch(() => {}); // without a loop it stays open, or it would run on and shut
  }
  play(on) { if (this.off || this.lock) return; this.want = on && (this.kind === "hero" || !calm.matches); if (on) this.asked = performance.now(); if (this.want) this.run(); else this.stop(); }
  async run() {
    if (this.phase === "loading") return; if (this.phase === "in") return;
    if (this.phase === "out") { const h = 1 - opened(this.a.currentTime - START - this.c.loop); this.phase = "in"; this.jump(when(Math.max(0, h))); if (this.a === this.q) this.sharpen(); return; }
    this.phase = "loading"; this.c = this.spec(); if (byHand && !this.q && this.url.quick) this.q = this.make(this.url.quick); this.warm(); let v = this.f?.readyState > 2 && !(byHand && this.q) ? this.f : this.q || this.f;
    if (!v) { const size = this.small ? "quick" : "fine"; let url; try { url = await this.load(size); } catch (e) { this.phase = "still"; return void console.warn("clip", this.name, e); } if (!this.want || this.off) return void (this.phase = "still"); v = size === "quick" ? (this.q ||= this.make(url)) : (this.f ||= this.make(url)); }
    const i = this.still; if (i && !i.naturalWidth) { if (!i.complete) await once(i, "load", "error"); if (!i.naturalWidth || !this.want || this.off) return void (this.phase = "still"); } // the clip came before the still picture: without its size there is no place to put the clip
    this.a = v; this.place(); this.watch ||= new ResizeObserver(() => this.a && this.place()); this.watch.observe(this.el);
    this.phase = "in"; try { if (v.currentTime > 0.01) v.currentTime = 0; this.pace(); await start(v); } catch { this.phase = "still"; return; }
    if (this.a !== v || this.phase !== "in") return; if (byHand && v !== this.q && this.url.quick) { halt(v); this.phase = "still"; return this.run(); }
    this.shown(v, () => { if (this.phase === "still" || this.a !== v) return; v.style.opacity = 1; this.el.classList.add("lab-live"); log("moving", { name: this.c.file, size: v === this.q ? "quick" : "fine", ms: performance.now() - this.asked, video: v }); }); this.el.classList.toggle("lab-on", this.want);
    this.copy(); this.tick(); if (v === this.q) this.sharpen();
  }
  copy() { // a second copy waits at the start of the loop
    if (films || !this.c.loop || this.c.finish || this.b) return; const b = (this.b = this.make(this.a.src)); b.addEventListener("loadedmetadata", () => { b.currentTime = START; }, { once: true }); this.place();
  }
  async sharpen() { // the sharp clip takes over from the tiny one, at the same moment of the movement
    if (byHand || films) return; const q = this.a, c = this.c, end = START + c.loop, on = () => !this.off && this.phase === "in" && this.q === q && (this.a === q || this.b === q) && this.c === c, frame = () => new Promise(requestAnimationFrame);
    if (!this.url.fine) await this.load("fine").catch(() => {}); if (!on() || !this.url.fine) return;
    this.warm(); const f = this.f; if (f.readyState < 2) await once(f, "loadeddata", "error");
    if (!c.loop) { // it stands still once it is open: the sharp picture simply comes over the tiny one
      while (on() && this.a.currentTime < START) await wait(30); if (!on() || this.f !== f) return; f.currentTime = START + 0.01; await once(f, "seeked", "error"); await frame(); await frame(); if (!on() || this.f !== f) { f.currentTime = 0; return; }
      this.a = f; this.place(); f.style.transition = "opacity .14s linear"; f.style.opacity = 1; log("sharp", { name: c.file, ms: performance.now() - this.asked, video: f }); return void setTimeout(() => { f.style.transition = ""; q.style.opacity = 0; halt(q); if (q.readyState > 0) q.currentTime = 0; }, 170);
    }
    while (on() && (this.a.currentTime > end - 0.5 || this.swap)) await wait(60); if (!on() || this.f !== f) return; // not over the seam of the loop
    const t = this.a.currentTime + 0.18 * (this.a.playbackRate || 1); f.currentTime = t; await once(f, "seeked", "error"); while (on() && this.a.currentTime < t - 0.02) await frame();
    if (!on() || this.f !== f) { f.currentTime = 0; return; } this.place();
    const late = this.a.currentTime - f.currentTime; if (late > 0.05) f.late = performance.now() + late * 2000; this.pace(f); // caught up within a few frames
    await start(f).catch(() => {}); if (!on()) { halt(f); f.currentTime = 0; return; }
    this.shown(f, () => {
      if (!on()) { halt(f); f.currentTime = 0; return; } const old = this.a, b = this.b; f.style.transition = "opacity .14s linear, transform 1.2s cubic-bezier(.35, .1, .2, 1)"; f.style.opacity = 1; this.a = f; this.b = null; this.copy(); log("sharp", { name: c.file, ms: performance.now() - this.asked, video: f });
      setTimeout(() => { f.style.transition = ""; for (const v of [old, b]) if (v && v !== q) this.free(v); q.style.opacity = 0; halt(q); if (q.readyState > 0) q.currentTime = 0; }, 170);
    });
  }
  pace(v = this.a) { // a tapped object opens and shuts at double speed: 60 pictures a second, one for every refresh of the screen. What it does while open keeps its own speed
    if (!v) return; const t = v.currentTime, r = (this.kind === "hero" && (this.phase === "out" || t < START - 0.02) ? TAP : 1) * (v.late > performance.now() ? 1.5 : 1); if (v.playbackRate !== r) v.playbackRate = r;
  }
  shown(v, f) { "requestVideoFrameCallback" in v ? v.requestVideoFrameCallback(f) : setTimeout(f, 60); }
  stop() {
    this.el.classList.remove("lab-on"); if (this.phase !== "in") return; const t = this.a.currentTime, end = START + this.c.loop; this.phase = "out"; start(this.a).catch(() => {});
    if (t < START - 0.02) this.jump(end + when(1 - opened(t))); else if (this.c.loop && !this.c.finish) this.jump(end); this.tick(); // otherwise the closing simply follows
  }
  jump(t) { // go to another moment, with a quick cross-fade over the step
    const v = this.a, g = (this.ghost ||= Object.assign(document.createElement("canvas"), { className: "lab-canvas lab-clip" })); this.el.classList.toggle("lab-on", this.want);
    try { g.width = v.videoWidth / 2; g.height = v.videoHeight / 2; g.getContext("2d").drawImage(v, 0, 0, g.width, g.height); g.style.cssText = v.style.cssText; g.style.transition = "none"; g.style.opacity = 1; v.after(g); } catch {}
    v.currentTime = Math.min(t, (v.duration || 1e3) - 0.05); this.pace(); start(v).catch(() => {}); this.shown(v, () => { g.style.transition = "opacity .16s linear, clip-path .25s"; g.style.opacity = 0; setTimeout(() => g.style.opacity === "0" && g.remove(), 200); });
  }
  tick() {
    cancelAnimationFrame(this.raf); const f = () => {
      const v = this.a, c = this.c, end = START + c.loop; if (!v || this.phase === "still") return; const t = v.currentTime; this.pace();
      if (this.phase === "in") {
        if (!c.loop) { if (t >= START - 0.03) { halt(v); v.currentTime = START + 0.01; return; } } // stays open, nothing left to do
        else if (c.finish || films) { if (t >= end - 0.02) v.currentTime = START; }
        else if (t >= end - 0.03 && this.b && this.b.readyState > 2 && !this.swap) { this.swap = true; const n = this.b; start(n).then(() => this.shown(n, () => { n.style.opacity = 1; v.style.opacity = 0; halt(v); v.currentTime = START; this.a = n; this.b = v; this.swap = false; if (this.phase === "still") this.rest(); })).catch(() => (this.swap = false)); } // the second copy is ready at the start of the loop: no gap
        else if (t >= end + 0.12 && !this.swap) v.currentTime = START;
      } else if (t >= v.duration - 0.04 || v.ended) return this.rest();
      this.raf = requestAnimationFrame(f);
    }; this.raf = requestAnimationFrame(f);
  }
  rest() {
    this.phase = "still"; this.el.classList.remove("lab-live", "lab-on"); for (const v of new Set([this.a, this.b, this.q, this.f])) if (v) { halt(v); v.style.opacity = 0; if (v !== this.q && v !== this.f) this.free(v); else if (v.readyState > 0) v.currentTime = 0; }
    this.a = this.b = null; if (this.want) this.run(); else { warm(); this.prime(); }
  }
  prime() { if (this.kind === "hero" && this.f && !this.a) this.f.prime?.(); }
  drop() { cancelAnimationFrame(this.raf); for (const v of new Set([this.a, this.b, this.q, this.f])) this.free(v); this.ghost?.remove(); this.a = this.b = this.q = this.f = null; this.url = {}; this.swap = false; this.phase = "still"; this.el.classList.remove("lab-live", "lab-on"); }
}

const beside = (f) => new URL(f + new URL(import.meta.url).search, import.meta.url).href, lib = beside("lab.js"), sides = beside("twist.js");
const twists = (name) => !!TURNS[name]?.rows?.["0"] && "VideoDecoder" in window; // rendered from all sides beforehand (twist.js); the others are drawn live (lab.js)
/* The big object of a project page. Hovering leaves it alone. A tap opens it, the next tap puts it back. Dragging it, swiping sideways with two fingers or the
   round button switches 3D on, in the state it is in (open or at rest). In 3D a tap still opens and shuts it; only the button switches 3D off. */
const ICON = '<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M39.6 17.5A17 17 0 0 0 9.3 15.6M8.4 30.5a17 17 0 0 0 30.3 1.9"/><path d="M9.6 8.6l-.6 7.4 7.3-.4M38.4 39.4l.6-7.4-7.3.4" stroke-linejoin="miter"/><text x="24" y="28.6" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor" stroke="none">3D</text></svg>';
function offer(x) {
  const el = x.el, node = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; if (text) n.textContent = text; if (tag === "button") n.type = "button"; return n; }, button = node("button", "lab-open"); let busy = false, lab = null, act = false, turned = 0, held = false, round = twists(x.name); el.append(button); button.innerHTML = ICON;
  const lit = (on) => { button.setAttribute("aria-pressed", on); button.setAttribute("aria-label", on ? "Exit 3D" : "Turn it in 3D"); button.title = on ? "Exit 3D" : "Turn it in 3D"; }; lit(false);
  const start = async () => {
    if (busy || lab) return; busy = true; const step = (k) => button.style.setProperty("--k", k), slow = setTimeout(() => button.classList.add("lab-wait"), 300); step(0.05); lit(true); // the ring around the button fills while it loads
    try {
      if (round) try { const m = await import(sides); lab = await m.twist(el, x, step, { held: () => held }); } catch (e) { console.warn("3D", e); x.freeze(); round = false; } // this browser cannot: the live one
      if (!lab) { const m = await import(lib); lab = await m.activate(el, step, x.want); x.freeze(x.a ? x.a.currentTime : 0); }
      x.turning = lab; el.classList.add("lab-3d"); if (held) lab.hold(); if (act) lab.show(); else lab.turn(turned);
    } catch (e) { console.warn("3D", e); const note = node("span", "lab-note", "3D could not start here"); note.setAttribute("role", "status"); el.append(note); setTimeout(() => note.remove(), 2600); x.freeze(); lit(false); }
    clearTimeout(slow); button.classList.remove("lab-wait"); busy = false; act = false; turned = 0;
  };
  const leave = async () => { const l = lab; if (!l || busy) return; busy = true; lit(false); el.classList.remove("lab-3d"); await l.close(); x.freeze(); lab = x.turning = null; busy = false; };
  const flip = async () => { // a tap in 3D: open or shut
    if (!round) { if (lab.tap) return lab.act(); lab.act(); x.freeze(); x.play(!x.want); const l = lab; return void wait(2300).then(() => lab === l && x.freeze(x.a ? x.a.currentTime : 0)); } // the live one moves at any angle; the clip underneath goes along unseen
    busy = true; const l = lab, go = !x.want; await l.close(() => { x.freeze(); x.play(go); }); lab = x.turning = null; // back to the front, the clip opens or shuts it, and it can be turned again
    for (const t = performance.now(); performance.now() - t < 5000 && !held && !(x.want ? x.phase === "in" && x.a?.currentTime >= START - 0.05 : x.phase === "still"); ) await wait(16); busy = false; if (off) { off = false; return void el.classList.remove("lab-3d"); } await start();
  }; let off = false;
  const on = { free: () => round, start() { held = true; lab ? lab.hold() : start(); }, move(dx, dt, dy) { lab ? lab.move(dx, dt, dy) : (turned += dx); }, end(threw) { held = false; lab?.release(threw); }, tap() { if (busy) return; if (lab) flip(); else { x.play(!x.want); if (round && x.want) setTimeout(() => x.phase === "in" && import(sides).then((m) => m.ahead(x.name, true)).catch(() => {}), 1100); /* not while it opens: a phone cannot decode both at once */ } } }; drag(el, on);
  let far = 0, idle = 0; // two fingers sideways on a trackpad: turns it, instead of leafing back through the browser's history
  el.addEventListener("wheel", (e) => {
    if (e.ctrlKey || (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && far < 12)) return; e.preventDefault(); const was = far; far += Math.abs(e.deltaX); if (far < 12) return; if (was < 12) on.start(); on.move(-e.deltaX, 1 / 60, 0);
    clearTimeout(idle); idle = setTimeout(() => { far = 0; on.end(false); }, 140);
  }, { passive: false });
  el.addEventListener("keydown", (e) => { if (e.key === "Escape" && lab) leave(); });
  el.addEventListener("pointerenter", () => import(round ? sides : lib).catch(() => {}), { once: true });
  button.addEventListener("click", () => { if (lab) leave(); else if (busy) { if (button.getAttribute("aria-pressed") === "true") { off = true; lit(false); } } else { act = true; start(); } });
}

let loading = false, again = false, ahead = false, settle = 0, point = null, soon = 0;
const nearest = () => { // the cards people are most likely to act on: around the mouse, or the middle of the screen
  const p = point || { x: innerWidth / 2, y: innerHeight / 2 }, d = (x) => { const r = x.el.getBoundingClientRect(); return x.want ? -1 : Math.hypot(Math.max(r.left - p.x, 0, p.x - r.right), Math.max(r.top - p.y, 0, p.y - r.bottom)); };
  return [...all].filter((x) => x.kind !== "mini" && x.el.offsetWidth).map((x) => [d(x), x]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
};
function warm() { nearest().forEach((x, i) => (i < WARM ? x.warm() : x.cool())); }
addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; point = { x: e.clientX, y: e.clientY }; soon ||= setTimeout(() => { soon = 0; warm(); }, 80); }, { passive: true });
async function queue() { // after the pictures: the tiny clips of all cards, then the sharp ones, nearest first. On a project page its own object goes first, then the files for its 3D mode, and cards get a sharp clip once they come near
  if (loading) return void (again = true); if (saver() || calm.matches) return; loading = true;
  const page = [...all].some((x) => x.kind === "hero"), lane = async (size, hero) => { for (;;) { if (again && size === "fine") return; if (films && size === "quick") return; const x = nearest().find((x) => !x.got[size] && !x.url[size] && !x.off && (!hero || x.kind === "hero") && (size === "quick" || (!page && !films) || x.near)); if (!x) return; x.got[size] = true; await x.load(size).catch(() => {}); } };
  if (page) { await lane("quick", true); await lane("fine", true); if (!ahead) { ahead = true; const x = nearest().find((x) => x.kind === "hero"); if (x) await import(twists(x.name) ? sides : lib).then((m) => m.ahead(x.name)).catch(() => {}); } }
  await Promise.all([lane("quick"), lane("quick"), lane("quick")]); await lane("fine"); loading = false; if (again) { again = false; queue(); }
}
function centre() { // no hover on touch screens: what is in the middle of the screen plays
  if (mouse.matches || calm.matches || saver()) return; const mid = innerHeight / 2; let best = null, d0 = innerHeight * 0.32;
  for (const x of all) { if (x.kind !== "card" || x.off) continue; const r = x.el.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid) + Math.abs(r.left + r.width / 2 - innerWidth / 2) * 0.2; if (d < d0) { d0 = d; best = x; } }
  for (const x of all) if (x.kind === "card" && x.want !== (x === best)) x.play(x === best);
}
const els = [...document.querySelectorAll("[data-lab]")].filter((e) => CLIPS[e.dataset.lab] && e.querySelector(".lab-still"));
const near = new IntersectionObserver((es) => { es.forEach((e) => { const x = e.target.lab; x.near = e.isIntersecting; if (!x.near && x.want && !mouse.matches) x.play(false); }); if (ready) queue(); }, { rootMargin: "50% 0px" }); let ready = false;
els.forEach((el) => { el.lab = new Clip(el); near.observe(el); });
const begin = () => { ready = true; log("pictures"); queue(); centre(); };
{ const seen = [...document.querySelectorAll(".lab-still")].filter((i) => i.offsetWidth && !i.complete && i.getBoundingClientRect().top < innerHeight); Promise.race([Promise.all(seen.map((i) => once(i, "load", "error"))), wait(5000)]).then(begin); }
new MutationObserver(() => { for (const x of all) if (x.c && !x.off && x.spec() !== x.c) { x.drop(); x.c = null; x.got = {}; if (x.want) x.run(); } if (ready) queue(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); // the other theme may have its own clip
addEventListener("scroll", () => { clearTimeout(settle); settle = setTimeout(centre, 120); }, { passive: true });
