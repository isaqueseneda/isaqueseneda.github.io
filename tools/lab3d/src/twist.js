// The 3D mode of the objects whose clips are path traced (Boring Phone, Pringheels, Our Ice, Bar Experience). That light is far too heavy to draw live,
// so every side was rendered beforehand (images/3d/turn, made by turns.py) and dragging goes through those pictures. The first picture lies exactly over
// the hover clip, so going in and out shows no change of look. One file = one tilt, all the way round; the tilted ones load after the straight one.
import TURNS from "./turns.json"; import { print } from "./film.js";
const base = new URL("../../", import.meta.url).href, files = new Map(), calm = matchMedia("(prefers-reduced-motion: reduce)"), FADE = 180;
const dark = () => document.documentElement.classList.contains("dark-mode"), rows = (T) => (dark() && T.rowsDark) || T.rows, pose = (name, open) => (open || !TURNS[name].rest?.rows ? TURNS[name] : TURNS[name].rest); // two poses: open, and at rest
function load(r, light) { // light: the same pictures, 432 px high
  const id = (light ? "light/" : "") + r.file;
  if (!files.has(id)) files.set(id, fetch(`${base}images/3d/turn/${id}.bin?${light ? r.l : r.v}`).then((q) => { if (!q.ok) throw new Error(q.status + " " + r.file); return q.arrayBuffer(); }).then((all) => { const n = new DataView(all).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))); let a = 4 + n; h.data = h.sizes.map((s) => new Uint8Array(all, (a += s) - s, s)); h.name = id; return h; }).catch((e) => { files.delete(id); throw e; }));
  return files.get(id);
}

// Decodes one group of pictures at a time (a group starts with a key picture) and keeps the latest ones, so turning back and forth costs nothing.
function reader(w, h) {
  const kept = new Map(), most = Math.max(24, Math.min(h < 500 ? 240 : 90, Math.floor(1.3e8 / (w * h * 4)))), spare = []; let dec = null, onof = 0, of = "", busy = false, want = [], dead = false, wrong = 0, then = () => {};
  const put = (key, f, on) => { let c = kept.get(key); if (!c) { c = spare.pop() || Object.assign(document.createElement("canvas"), { width: w, height: h }); c.ctx ||= c.getContext("2d"); } print(c.ctx, f, w, h, on); kept.delete(key); kept.set(key, c); while (kept.size > most) { const k = kept.keys().next().value; spare.push(kept.get(k)); kept.delete(k); } };
  const work = async () => {
    if (busy || dead) return; const job = want.shift(); if (!job) return; busy = true; const { file: f, g } = job;
    try {
      if (!dec || dec.state === "closed") { of = ""; dec = new VideoDecoder({ output: (p) => { try { if (!dead) put(`${of}:${Math.round(p.timestamp / 1000)}`, p, onof); } finally { p.close(); } }, error: (e) => console.warn("turn", e) }); }
      if (of !== f.name) { dec.configure({ codec: f.codec, codedWidth: w, codedHeight: h * 2, description: Uint8Array.from(atob(f.avcc), (x) => x.charCodeAt(0)), optimizeForLatency: true }); of = f.name; onof = f.on; }
      for (let i = g * f.gop; i < Math.min(f.sizes.length, (g + 1) * f.gop); i++) dec.decode(new EncodedVideoChunk({ type: i % f.gop ? "delta" : "key", timestamp: i * 1000, data: f.data[i] }));
      await dec.flush(); wrong = 0;
    } catch (e) { if (!dead && ++wrong > 3) console.warn("turn", e); if (dec?.state !== "closed") try { dec.close(); } catch {} dec = null; if (wrong > 3) want = []; else want.unshift(job); }
    busy = false; if (!dead) { then(); work(); }
  };
  return {
    get(f, i) { const k = `${f.name}:${i}`, c = kept.get(k); if (c) { kept.delete(k); kept.set(k, c); } return c; },
    ask(list) { want = list; work(); }, // the newest wish replaces the older ones
    get idle() { return !busy && !want.length; },
    on(fn) { then = fn; }, close() { dead = true; want = []; try { dec?.close(); } catch {} kept.clear(); spare.length = 0; },
  };
}

// Can this computer keep up with the sharp pictures while the object turns? Measured while turning; once it cannot, the light ones are used for the rest of the visit,
// and the sharp one comes as soon as the object stands still.
let weak = (navigator.deviceMemory || 8) < 4 || (navigator.hardwareConcurrency || 8) < 4; try { weak ||= sessionStorage.getItem("lab-weak") === "1"; } catch {}
const tired = () => { if (weak) return; weak = true; try { sessionStorage.setItem("lab-weak", "1"); } catch {} };
const waiting = new Map(); // readers that have the first pictures ready, so a drag is answered at once
export async function ahead(name, open = false) { // clips.js calls this once the page's own clip is in, and again when the object opens
  const T = pose(name, open), f = await load(rows(T)["0"]); if (waiting.has(f.name)) return; for (const [k, r] of waiting) { r.close(); waiting.delete(k); }
  const r = reader(T.w, T.h); waiting.set(f.name, r); r.ask([0, 1, Math.ceil(f.sizes.length / f.gop) - 1].map((g) => ({ file: f, g }))); if (!open && T !== TURNS[name]) load(rows(TURNS[name])["0"]).catch(() => {});
}
export async function twist(el, x, step = () => {}, how = {}) {
  const name = el.dataset.lab, opened = x.want || !TURNS[name].rest?.rows, T = pose(name, opened); step(0.2); let list = rows(T), open = { 0: await load(list["0"]) }; step(0.7);
  const { w, h } = T, first = open[0], ok = await VideoDecoder.isConfigSupported({ codec: first.codec, codedWidth: w, codedHeight: h * 2, description: Uint8Array.from(atob(first.avcc), (c) => c.charCodeAt(0)) }).catch(() => ({})); if (!ok.supported) throw new Error("no decoder");
  const full = waiting.get(first.name) || reader(w, h), c = document.createElement("canvas"), ctx = c.getContext("2d"); c.width = w; c.height = h; c.className = "lab-canvas lab-twist"; c.setAttribute("aria-hidden", "true"); Object.assign(c.style, { left: 0, top: 0, width: w + "px", height: h + "px", transformOrigin: "0 0", opacity: 0, transition: `opacity ${FADE}ms linear` });
  let yaw = 0, tilt = 0, lean = 0, spin = 0, p = 0, vp = 0, goal = 1, way = 1, held = false, show = null, home = null, raf = 0, last = 0, drawn = null, asked = "", closed = false, seen = true, over = false; // over: it has fully taken the clip's place; only then it starts to move, or the object would be seen twice
  // the light pictures, one file per tilt; a computer that cannot keep up shows them while the object moves
  let lite = null, bad = 0, moving = false, seenAt = [0, 0, 0]; const small = {}, spare = async (t) => { if (small[t] !== undefined || !list[t]?.l) return; small[t] = null; const l = list, f = await load(l[t], true).catch(() => null); if (l !== list || !f) return; small[t] = f; lite ||= reader(f.w, f.h); lite.on(wake); wake(); };
  // the picture for this angle, or the nearest one that is ready
  const level = () => Object.keys(open).map(Number).reduce((a, b) => (Math.abs(b - tilt) < Math.abs(a - tilt) ? b : a), 0);
  let lagging = 0; const pick = () => {
    const t = level(); if (weak && small[t] === undefined) spare(t); const low = weak && moving && small[t], f = low || open[t], read = low ? lite : full; const n = f.sizes.length, turn = (((yaw / (2 * Math.PI)) % 1) + 1) % 1, at = Math.round(turn * n) % n, g = Math.floor(at / f.gop), G = Math.ceil(n / f.gop), near = (k) => ((k % G) + G) % G, need = [g, near(g + way), near(g + 2 * way), near(g - way)].filter((k) => { for (let i = k * f.gop; i < Math.min(n, (k + 1) * f.gop); i++) if (!read.get(f, i)) return true; return false; });
    const key = f.name + need.join(); if (key !== asked) { asked = key; read.ask(need.map((k) => ({ file: f, g: k }))); }
    if (weak && !low && lite && small[t] && !read.get(f, at)) { const s = small[t], k = Math.round(turn * s.sizes.length) % s.sizes.length, m = lite.get(s, k); if (m) { drawn = null; ctx.globalCompositeOperation = "copy"; ctx.drawImage(m, 0, 0, w, h); return false; } } // it has just stopped: the light picture stays until the sharp one of exactly this side is there
    for (let d = 0; d < 14; d++) for (const s of d ? [-way, way] : [1]) { const i = (((at + s * d) % n) + n) % n, m = read.get(f, i); if (m) { if (m !== drawn || drawn.key !== f.name + i) { drawn = m; m.key = f.name + i; ctx.globalCompositeOperation = "copy"; ctx.drawImage(m, 0, 0, w, h); } lagging = d; if (moving && !low) { bad = Math.max(0, bad + (d > 1 ? 1 : -0.25)); if (bad > 6) tired(); } return d === 0; } }
    if (moving && !low && ++bad > 6) tired(); lagging = 99; return false;
  };
  // from its place over the clip (p = 0) to the whole object in view (p = 1)
  const place = () => {
    const o = el.getBoundingClientRect(), z = o.width / (el.offsetWidth || o.width) || 1, W = el.clientWidth, H = el.clientHeight, s1 = Math.min(H / h, W / (w * (name === "ourice" ? 0.72 : 0.97))); let s = s1, X = W / 2, Y = H / 2;
    const from = opened ? x.a : x.still; if (p < 0.9995 && from) { const b = from.getBoundingClientRect(), [k, dx, dy] = !opened ? T.still : /-card$/.test(x.c.file) ? T.card : /-tall$/.test(x.c.file) && T.tall ? T.tall : T.hero, hh = (opened ? b.height : Math.min(b.height, (b.width * from.naturalHeight) / from.naturalWidth)) / z / 2, s0 = (k * hh * 2) / h, X0 = (b.left + b.width / 2 - o.left) / z - el.clientLeft + dx * hh, Y0 = (b.top + b.height / 2 - o.top) / z - el.clientTop + dy * hh; s = s0 * Math.pow(s1 / s0, p); const q = Math.abs(s1 - s0) < 1e-3 ? p : (s - s0) / (s1 - s0); X = X0 + (W / 2 - X0) * q; Y = Y0 + (H / 2 - Y0) * q; }
    c.style.transform = `translate(${X - (w * s) / 2}px, ${Y - (h * s) / 2}px) scale(${s})`;
  };
  const frame = (now) => {
    raf = 0; if (closed) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now; let move = held;
    if (!over) move = true; else if (calm.matches) { p = goal; vp = 0; } else if (Math.abs(goal - p) > 1e-4 || Math.abs(vp) > 1e-3) { const a = goal ? 150 * (goal - p) - 24.5 * vp : 420 * (goal - p) - 41 * vp; vp += a * dt; p += vp * dt; if (Math.abs(goal - p) < 1e-3 && Math.abs(vp) < 1e-2) { p = goal; vp = 0; } move = true; }
    if (show && !over) move = true; else if (show) { show.t += dt / show.long; const e = Math.min(1, show.t), k = e * e * (3 - 2 * e); way = show.to > show.from ? 1 : -1; yaw = show.from + (show.to - show.from) * k; if (e >= 1) show = null; move = true; }
    else if (home !== null) { yaw += (home - yaw) * (1 - Math.exp(-18 * dt)); if (Math.abs(home - yaw) < 0.01) yaw = home; else move = true; }
    else if (!held && Math.abs(spin) > 0.03) { yaw += spin * dt; way = Math.sign(spin); spin *= Math.exp(-2 * dt); move = true; }
    if (Math.abs(lean - tilt) > 0.02) { tilt += (lean - tilt) * (1 - Math.exp(-14 * dt)); move = true; } else tilt = lean;
    if (yaw !== seenAt[0] || tilt !== seenAt[1]) seenAt = [yaw, tilt, now]; moving = now - seenAt[2] < 90; if (dt > 0.03 && last && move && over) { if ((bad += 0.7) > 6) tired(); } const sharp = pick(); place(); if ((move || !sharp) && seen) raf = requestAnimationFrame(frame);
  }, wake = () => { if (!raf && !closed) { last = 0; raf = requestAnimationFrame(frame); } };
  full.on(wake); if (weak) spare("0"); else setTimeout(() => !closed && spare("0"), 900);
  const until = async (f, ms) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise((r) => setTimeout(r, 12)); return f(); };
  waiting.delete(first.name); if (opened) { x.play(true); await until(() => x.phase === "in" && x.a && (how.held?.() || x.a.currentTime >= 1.75), 6000); if (!x.a) { full.close(); throw new Error("no clip"); } } step(0.9); // it opens first, as on hover; somebody who is already dragging does not wait
  el.append(c); await until(() => pick(), 4000); step(1); place(); x.freeze(opened ? T.at : 0); const quickly = how.held?.() ? 90 : FADE; c.style.transitionDuration = quickly + "ms"; const under = (on) => el.classList.toggle("lab-under", !on);
  c.getBoundingClientRect(); c.style.opacity = 1; setTimeout(() => { if (closed) return; over = true; if (goal) under(false); }, quickly + 20);
  const more = async () => { const l = list; for (const t of Object.keys(l).filter((t) => t !== "0").sort((a, b) => Math.abs(a) - Math.abs(b))) { if (closed || l !== list) return; if (!open[t]) try { const f = await load(l[t]); if (l === list) { open[t] = f; asked = ""; } } catch {} } wake(); }; let tilts = false; const wantTilts = () => { if (!tilts) { tilts = true; more(); } };
  if (matchMedia("(hover: hover)").matches && !navigator.connection?.saveData) setTimeout(wantTilts, 600);
  const most = Math.max(...Object.keys(list).map(Number)), perPixel = () => 5 / Math.max(320, Math.min(el.clientWidth, 900)), key = (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key], v = { ArrowUp: -5, ArrowDown: 5 }[e.key]; if (k) { show = null; spin = k * 2.4; } else if (v) { wantTilts(); lean = Math.max(-most, Math.min(most, lean + v)); } else return; wake(); e.preventDefault(); };
  const act = () => { show = { from: yaw, to: yaw + way * 2 * Math.PI, t: 0, long: calm.matches ? 0.01 : 2.6 }; spin = 0; wake(); }; // once all the way round
  el.addEventListener("keydown", key); const tab = el.getAttribute("tabindex"); el.tabIndex = 0; el.focus({ preventScroll: true });
  const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); }), ro = new ResizeObserver(wake), mo = new MutationObserver(async () => { const l = rows(T); if (l === list) return; list = l; const f = await load(l["0"]).catch(() => null); if (!f || l !== list) return; open = { 0: f }; for (const k in small) delete small[k]; drawn = null; asked = ""; if (tilts) more(); wake(); }); io.observe(el); ro.observe(el); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); wake();
  return {
    show: act, hold() { held = true; show = null; spin = 0; wake(); }, turn(dx) { yaw += dx * perPixel(); if (dx) way = Math.sign(dx); wake(); },
    move(dx, dt, dy = 0) { const d = dx * perPixel(); yaw += d; if (dx) way = Math.sign(dx); spin += (d / dt - spin) * 0.4; if (dy) { wantTilts(); lean = Math.max(-most, Math.min(most, lean + dy * 0.12)); } wake(); },
    release(threw) { held = false; if (!threw) spin = 0; wake(); },
    async close(then) { // back to the front, over the clip, and the clip goes on. then: called as soon as the clip is seen again
      held = false; show = null; spin = 0; lean = 0; goal = 0; home = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI; way = home > yaw ? 1 : -1; c.style.transitionDuration = (then ? 90 : FADE) + "ms"; if (opened && x.phase !== "in") { x.freeze(); x.play(true); await until(() => x.phase === "in" && x.a, 1500); } wake();
      if (opened) x.freeze(T.at); await until(() => p < (then ? 0.02 : 0.006) && Math.abs(yaw - home) < 0.02, 1600); under(true); await new Promise((r) => setTimeout(r, then ? 20 : 60)); c.style.opacity = 0; if (then) then(); else if (opened) x.freeze(); await new Promise((r) => setTimeout(r, (then ? 90 : FADE) + 20));
      closed = true; cancelAnimationFrame(raf); full.close(); lite?.close(); io.disconnect(); ro.disconnect(); mo.disconnect(); el.removeEventListener("keydown", key); tab === null ? el.removeAttribute("tabindex") : el.setAttribute("tabindex", tab); c.remove();
    },
    get state() { return { yaw, tilt, p, off: lagging, weak, light: !!(weak && moving && small[level()]), row: level(), n: Object.keys(open).length }; },
  };
}
