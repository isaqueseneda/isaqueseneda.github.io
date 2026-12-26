// Clips on phones, without <video>. An iPhone loads nothing of a video before it plays, refuses to play it in Low Power Mode and allows only a few
// at once. So phones get their own files (images/3d/clips/phone, made by phone.py): H.264 with the colour on top and the transparency below it.
// film(url) gives a canvas that decodes them with WebCodecs and behaves like the video the player in clips.js expects: play, pause, currentTime…
export const films = "VideoDecoder" in window && window.matchMedia("(hover: none)").matches;
const AHEAD = 8; // frames decoded in advance: enough for playing at double speed
const VERT = "attribute vec2 p; varying vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }", FRAG = "precision mediump float; varying vec2 v; uniform sampler2D t; uniform float e, o; void main() { float y = clamp((1. - v.y) * .5, e, .5 - e), a = texture2D(t, vec2(v.x, y + .5)).g; a = a < .012 || (o > .5 && y < e * 8.) ? 0. : a; vec3 c = texture2D(t, vec2(v.x, y)).rgb; gl_FragColor = vec4(o > .5 ? c * a : min(c, a), a); }"; // o: the colour runs on past the edges (runon.py), also into the first rows of the transparency below it: those stay empty // e: half a pixel, so the two halves do not bleed into each other
let press = null; // one drawing context for all: phones allow only a few
function printer() {
  if (press && !press.gl.isContextLost()) return press; const c = document.createElement("canvas"), gl = c.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true }), p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return (press = { c, gl, e: gl.getUniformLocation(p, "e"), o: gl.getUniformLocation(p, "o") });
}
export function print(ctx, f, w, h, on) { const { c, gl, e, o } = printer(); gl.uniform1f(o, on ? 1 : 0); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } gl.viewport(0, 0, w, h); gl.uniform1f(e, 0.375 / h); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.globalCompositeOperation = "copy"; ctx.drawImage(c, 0, 0); } // one decoded picture, colour above transparency, onto a canvas
export function film(url) {
  const v = document.createElement("canvas"), ctx = v.getContext("2d"); let clip = null, dec = null, frames = [], next = 0, skip = 0, due = 0, raf = 0, shown = 0, want = null, on = false, dead = false, flushed = false, broken = 0, waiting = [];
  const ready = fetch(url).then((r) => r.arrayBuffer()).then((all) => { const n = new DataView(all).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))); let a = 0; h.at = h.sizes.map((s) => (a += s) - s); h.data = new Uint8Array(all, 4 + n); h.key = new Set(h.keys); clip = h; v.width = h.w; v.height = h.h; });
  const clear = () => { for (const { f } of frames) f.close(); frames = []; flushed = false; if (dec && dec.state !== "closed") dec.close(); dec = null; };
  const seek = (i) => { // start decoding at the last key picture before frame i
    clear(); want = null; shown = skip = i; /* the new time counts at once: otherwise clips.js sees the old one, jumps again every frame and nothing is ever decoded */ next = clip.keys.filter((k) => k <= i).at(-1) ?? 0; due = 0;
    dec = new VideoDecoder({ output: (f) => { const i = Math.round((f.timestamp / 1e6) * clip.fps); if (i < skip) return f.close(); skip = 0; frames.push({ i, f }); }, error: (e) => { console.warn("clip", e); clear(); if (on && !dead && broken++ < 3) seek(shown); } }); // the phone can take the decoder away (another app, screen off)
    dec.configure({ codec: clip.codec, codedWidth: clip.w, codedHeight: clip.h * 2, description: Uint8Array.from(atob(clip.avcc), (x) => x.charCodeAt(0)), optimizeForLatency: true }); feed();
  };
  const feed = () => { if (!dec || dec.state !== "configured") return; while (frames.length + dec.decodeQueueSize < AHEAD || next < skip) { if (next >= clip.sizes.length) { if (!flushed) { flushed = true; dec.flush().catch(() => {}); } return; } const i = next++; dec.decode(new EncodedVideoChunk({ type: clip.key.has(i) ? "key" : "delta", timestamp: Math.round((i * 1e6) / clip.fps), data: clip.data.subarray(clip.at[i], clip.at[i] + clip.sizes[i]) })); } };
  const draw = (f) => print(ctx, f, clip.w, clip.h, clip.on);
  const tick = (now) => {
    if (!on || dead) return; raf = requestAnimationFrame(tick); if (want !== null || !dec) seek(want ?? shown); const step = 1000 / clip.fps / (v.playbackRate || 1);
    if (frames.length) { if (!due || now - due > 250) due = now; let pick = null; while (frames.length && due <= now + 4) { pick?.close(); const n = frames.shift(); pick = n.f; shown = n.i; due += step; } if (pick) { draw(pick); pick.close(); broken = 0; const w = waiting; waiting = []; w.forEach((f) => f(now)); } }
    feed();
  };
  const last = () => clip.sizes.length - 1, define = (o) => Object.defineProperties(v, Object.fromEntries(Object.entries(o).map(([k, d]) => [k, { configurable: true, ...d }])));
  define({
    readyState: { get: () => (clip ? 4 : 0) }, duration: { get: () => (clip ? clip.sizes.length / clip.fps : NaN) }, videoWidth: { get: () => v.width }, videoHeight: { get: () => v.height }, paused: { get: () => !on }, ended: { get: () => !!clip && want === null && shown >= last() },
    currentTime: { get: () => (clip ? (want ?? shown) / clip.fps : 0), set: (t) => { if (clip) want = Math.min(last(), Math.max(0, Math.round(t * clip.fps))); } },
    play: { value: async () => { await ready; if (dead) throw new Error("gone"); if (on) return; on = true; due = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } },
    prime: { value: () => ready.then(() => { if (!on && !dead && !dec) seek(want ?? shown); }).catch(() => {}) }, // decodes the first pictures already, so that a tap is answered at once
    pause: { value: () => { on = false; cancelAnimationFrame(raf); if (clip && dec) { want ??= Math.min(last(), shown + 1); clear(); } } }, // what was decoded ahead is thrown away, so a waiting card costs nothing
    requestVideoFrameCallback: { value: (f) => waiting.push(f) }, load: { value: () => { dead = true; on = false; cancelAnimationFrame(raf); clear(); waiting = []; } },
  });
  ready.catch((e) => console.warn("clip", e)); return v;
}
