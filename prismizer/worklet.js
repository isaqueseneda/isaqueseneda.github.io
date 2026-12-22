// SPDX-License-Identifier: GPL-3.0-or-later
//
// The audio thread. The instrument (the engine, the controls and their queue)
// is WebAssembly built from crates/web, and runs here, one render quantum at a
// time. The page talks to it over the port:
//
//   page -> here   {type: "call", id, method, args}      a call from the page
//                  {type: "demo", samples}               the demo voice, at this rate
//   here -> page   {type: "ready", sr}
//                  {type: "reply", id, ok, value|error}
//                  {type: "error", error}
//
// An AudioWorklet has no TextEncoder or TextDecoder, so the JSON goes in and
// out as UTF-8 by hand.

function utf8Bytes(text) {
  const bin = unescape(encodeURIComponent(text));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function utf8Text(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  }
  return decodeURIComponent(escape(bin));
}

class PrismizerProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.e = null;
    this.buf = null;
    this.early = [];
    this.port.onmessage = (ev) => {
      if (this.e) this.receive(ev.data);
      else this.early.push(ev.data);
    };
    const wasm = options.processorOptions && options.processorOptions.wasm;
    WebAssembly.instantiate(wasm, {}).then(
      (result) => {
        const e = result.instance.exports;
        e.pz_init(sampleRate);
        this.e = e;
        this.views();
        this.port.postMessage({ type: "ready", sr: sampleRate });
        for (const m of this.early) this.receive(m);
        this.early = [];
      },
      (err) => this.port.postMessage({ type: "error", error: String(err && err.message ? err.message : err) })
    );
  }

  // Views on the instrument's buffers, made again whenever its memory grows.
  views() {
    const e = this.e;
    const n = e.pz_max_frames();
    this.buf = e.memory.buffer;
    this.input = new Float32Array(this.buf, e.pz_in(), n);
    this.left = new Float32Array(this.buf, e.pz_left(), n);
    this.right = new Float32Array(this.buf, e.pz_right(), n);
  }

  call(method, args) {
    const e = this.e;
    const bytes = utf8Bytes(JSON.stringify({ method, args: args || [] }));
    const at = e.pz_request(bytes.length);
    new Uint8Array(e.memory.buffer, at, bytes.length).set(bytes);
    const len = e.pz_call(bytes.length);
    const reply = JSON.parse(utf8Text(new Uint8Array(e.memory.buffer, e.pz_reply(), len)));
    if (e.memory.buffer !== this.buf) this.views();
    return reply;
  }

  receive(m) {
    if (!m) return;
    if (m.type === "call") {
      let reply;
      try {
        reply = this.call(m.method, m.args);
      } catch (err) {
        reply = { ok: false, error: String(err && err.message ? err.message : err) };
      }
      if (m.id) this.port.postMessage({ type: "reply", id: m.id, ok: reply.ok, value: reply.value, error: reply.error });
    } else if (m.type === "demo" && m.samples) {
      const e = this.e;
      const at = e.pz_demo(m.samples.length);
      new Float32Array(e.memory.buffer, at, m.samples.length).set(m.samples);
      this.views();
    }
  }

  process(inputs, outputs) {
    const out = outputs[0];
    if (!this.e || !out || !out.length) return true;
    if (this.e.memory.buffer !== this.buf) this.views();
    const n = out[0].length;
    const voice = inputs[0] && inputs[0].length ? inputs[0][0] : null;
    if (voice) this.input.set(voice.subarray(0, n));
    else this.input.fill(0, 0, n);
    this.e.pz_process(n);
    out[0].set(this.left.subarray(0, n));
    if (out[1]) out[1].set(this.right.subarray(0, n));
    return true;
  }
}

registerProcessor("open-prismizer", PrismizerProcessor);
