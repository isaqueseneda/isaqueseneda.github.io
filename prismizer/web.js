// SPDX-License-Identifier: GPL-3.0-or-later
//
// The web page's shell. The page (app.js) was written for the desktop app and
// calls window.pywebview.api.<method>(...); this script gives it that object
// and answers it: the instrument's own calls go to the audio thread
// (worklet.js, running the WebAssembly instrument), and what belongs to a
// shell is answered here: the microphone or the demo voice, MIDI through the
// browser, and recording a take to the downloads.
//
// Browsers only start sound after a click, so boot() waits for the start
// screen: "Sing into your microphone" or "Hear it with a demo voice".

(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const VERSION = "web demo";

  let ctx = null;
  let node = null;
  let mic = null; // the microphone's MediaStream
  let micSource = null;
  let demoSamples = null;
  let midiAccess = null;
  let recorder = null;
  let recDest = null;
  let recStart = 0;

  const shell = {
    input: "demo", // 0 for the microphone
    midi: "all",
    midiCount: 0,
    midiLast: "-",
    midiError: null,
    status: "",
    error: null,
  };

  // --------------------------------------------------- calls to the audio thread

  const waiting = new Map();
  let nextId = 1;

  function toWorklet(method, args) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      node.port.postMessage({ type: "call", id, method, args: args || [] });
    });
  }

  function onWorklet(ev) {
    const m = ev.data || {};
    if (m.type === "reply") {
      const w = waiting.get(m.id);
      if (!w) return;
      waiting.delete(m.id);
      if (m.ok) w.resolve(m.value);
      else w.reject(new Error(m.error || "the instrument failed"));
    } else if (m.type === "ready") {
      workletReady(m);
    } else if (m.type === "error") {
      workletFailed(new Error(m.error));
    }
  }

  let workletReady = () => {};
  let workletFailed = () => {};

  // --------------------------------------------------------------- the shell

  function midiInputs() {
    if (!midiAccess) return [];
    return Array.from(midiAccess.inputs.values()).filter((p) => p.state !== "disconnected");
  }

  function wantsMidiFrom(name) {
    return shell.midi === "all" || shell.midi === name;
  }

  function withSettings(s) {
    s.version = VERSION;
    s.plugin = false;
    s.inputs = [
      { index: 0, name: "Microphone", channels: 1 },
      { index: "demo", name: "Demo voice (a sung 'ah')", channels: 1 },
    ];
    // "Speakers" in the name lets the page ask about headphones before you sing.
    s.outputs = [{ index: 0, name: "Speakers or headphones" }];
    s.input = shell.input;
    s.output = 0;
    s.in_channel = 0;
    s.in_channels = 1;
    s.midi = shell.midi;
    s.midi_available = midiInputs().map((p) => p.name);
    s.takes_dir = "";
    return s;
  }

  function withState(st) {
    const recording = !!(recorder && recorder.state === "recording");
    st.running = !!ctx && ctx.state === "running";
    st.device_ms = ctx ? Math.round(((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000 * 10) / 10 : 0;
    st.xruns = 0;
    st.recording = recording;
    st.rec_seconds = recording ? (performance.now() - recStart) / 1000 : 0;
    st.rec_error = null;
    st.last_take = null;
    st.midi_ports = midiInputs().map((p) => p.name).filter(wantsMidiFrom);
    st.midi_count = shell.midiCount;
    st.midi_last = shell.midiLast;
    st.midi_error = shell.midiError;
    st.status = shell.status;
    st.error = shell.error;
    return st;
  }

  function audioSession(kind) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = kind;
    } catch (_) { /* not this browser */ }
  }

  async function useMicrophone() {
    if (!mic) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("this browser gives no microphone to web pages");
      }
      // The voice untouched: echo cancellation, noise suppression and automatic
      // gain all smear the pitch and add delay.
      mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
    }
    if (!micSource) micSource = ctx.createMediaStreamSource(mic);
    micSource.connect(node);
    audioSession("play-and-record");
    await toWorklet("use_demo", [false]);
    shell.input = 0;
    shell.error = null;
  }

  async function useDemo() {
    if (micSource) {
      try { micSource.disconnect(); } catch (_) { /* already */ }
    }
    audioSession("playback");
    await toWorklet("use_demo", [true]);
    shell.input = "demo";
    shell.error = null;
  }

  async function setInput(v) {
    if (v === "demo") return useDemo();
    try {
      await useMicrophone();
    } catch (err) {
      shell.error = `No access to the microphone (${err && err.message ? err.message : err})`;
    }
  }

  // A few chords, so the demo voice is heard as a choir at once.
  const PROGRESSION = [[57, 60, 64], [53, 57, 60, 65], [55, 60, 64, 67], [55, 59, 62, 67]];
  let progressionTimers = [];
  function playProgression() {
    stopProgression();
    shell.status = "Playing a few chords for you. Then hold keys A to ' yourself.";
    let at = 300;
    PROGRESSION.forEach((chord, i) => {
      progressionTimers.push(setTimeout(() => {
        const prev = i > 0 ? PROGRESSION[i - 1].map((n) => ["off", n, 0]) : [];
        toWorklet("send", [prev.concat(chord.map((n) => ["on", n, 96]))]);
      }, at));
      at += 1900;
    });
    progressionTimers.push(setTimeout(() => {
      toWorklet("send", [PROGRESSION[PROGRESSION.length - 1].map((n) => ["off", n, 0])]);
      shell.status = "Your turn: hold keys A to ', or tap the piano.";
    }, at));
  }
  function stopProgression() {
    if (!progressionTimers.length) return;
    progressionTimers.forEach(clearTimeout);
    progressionTimers = [];
    toWorklet("all_notes_off", []);
    shell.status = "";
  }
  // Any key or tap of your own takes over from the demo chords.
  window.addEventListener("keydown", (e) => { if (!e.repeat && !e.metaKey && !e.ctrlKey) stopProgression(); }, true);
  document.addEventListener("pointerdown", (e) => {
    if (e.target && e.target.closest && e.target.closest(".piano")) stopProgression();
  }, true);

  // ------------------------------------------------------------------ MIDI

  function wireMidi() {
    for (const port of midiInputs()) {
      port.onmidimessage = (ev) => {
        if (!node || !wantsMidiFrom(port.name)) return;
        const bytes = Array.from(ev.data);
        if (bytes[0] >= 0xf0) return; // clock and other system messages
        shell.midiCount += 1;
        shell.midiLast = bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ");
        if ((bytes[0] & 0xf0) === 0x90) stopProgression();
        node.port.postMessage({ type: "call", id: 0, method: "midi", args: bytes });
      };
    }
    const btn = $("web-midi");
    const n = midiInputs().length;
    btn.textContent = n ? `MIDI: ${n === 1 ? midiInputs()[0].name : `${n} inputs`}` : "MIDI: nothing plugged in";
    btn.classList.toggle("connected", n > 0);
  }

  async function connectMidi() {
    if (!navigator.requestMIDIAccess) {
      shell.midiError = "This browser has no MIDI. Chrome, Edge and Firefox do.";
      shell.status = shell.midiError;
      $("web-midi").textContent = "No MIDI in this browser";
      return;
    }
    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      midiAccess.onstatechange = wireMidi;
      shell.midiError = null;
      wireMidi();
    } catch (err) {
      shell.midiError = "MIDI was not allowed";
      shell.status = "MIDI was not allowed. Allow it for this page in the browser to use a MIDI keyboard.";
    }
  }
  $("web-midi").addEventListener("click", connectMidi);

  // ------------------------------------------------------------- recording

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }

  function toggleRecord() {
    if (recorder && recorder.state === "recording") {
      recorder.stop();
      return Promise.resolve(null);
    }
    if (!window.MediaRecorder) {
      shell.status = "This browser cannot record a take.";
      return Promise.resolve(null);
    }
    if (!recDest) {
      recDest = ctx.createMediaStreamDestination();
      node.connect(recDest);
    }
    const chunks = [];
    recorder = new MediaRecorder(recDest.stream);
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const type = recorder.mimeType || "audio/webm";
      const ext = /mp4|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : "webm";
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `open-prismizer-${stamp()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      shell.status = "The take is in your downloads.";
    };
    recorder.start();
    recStart = performance.now();
    shell.status = "";
    return Promise.resolve(null);
  }

  // -------------------------------------------------------------- starting

  let begin;
  const started = new Promise((resolve) => { begin = resolve; });

  async function loadDemoVoice() {
    const res = await fetch("demo-voice.flac");
    const data = await res.arrayBuffer();
    const audio = await ctx.decodeAudioData(data);
    demoSamples = new Float32Array(audio.getChannelData(0));
    node.port.postMessage({ type: "demo", samples: demoSamples });
  }

  async function start(withMic) {
    const buttons = [$("start-mic"), $("start-demo")];
    buttons.forEach((b) => { b.disabled = true; });
    const errEl = $("start-error");
    errEl.hidden = true;
    try {
      if (!ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx || !window.AudioWorkletNode) throw new Error("This browser cannot run the instrument. Try a recent Chrome, Edge, Firefox or Safari.");
        ctx = new Ctx({ latencyHint: "interactive" });
        // Started by this click; the rest may take a moment.
        const resumed = ctx.resume();
        const [wasm] = await Promise.all([
          fetch("open-prismizer.wasm").then((r) => {
            if (!r.ok) throw new Error(`could not load the instrument (${r.status})`);
            return r.arrayBuffer();
          }),
          ctx.audioWorklet.addModule("worklet.js"),
        ]);
        node = new AudioWorkletNode(ctx, "open-prismizer", {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [2],
          channelCount: 1,
          channelCountMode: "explicit",
          channelInterpretation: "speakers",
          processorOptions: { wasm },
        });
        node.port.onmessage = onWorklet;
        await new Promise((resolve, reject) => {
          workletReady = resolve;
          workletFailed = reject;
        });
        node.connect(ctx.destination);
        await resumed;
        await loadDemoVoice();
      }
      if (withMic) {
        try {
          await useMicrophone();
        } catch (err) {
          await useDemo();
          playProgression();
          shell.error = `No access to the microphone (${err && err.message ? err.message : err}). ` +
            "Playing the demo voice instead";
          setTimeout(() => { shell.error = null; }, 9000);
        }
      } else {
        await useDemo();
        playProgression();
      }
      $("start").hidden = true;
      begin();
      // On a phone the piano is wider than the screen: start with middle C in view.
      setTimeout(() => {
        const c4 = document.querySelector('.piano [data-note="60"]');
        const kb = document.querySelector(".app > .keyboard");
        if (c4 && kb && kb.scrollWidth > kb.clientWidth) {
          kb.scrollLeft = c4.offsetLeft - kb.clientWidth / 2 + c4.offsetWidth * 3;
        }
      }, 300);
    } catch (err) {
      errEl.textContent = String(err && err.message ? err.message : err);
      errEl.hidden = false;
    } finally {
      buttons.forEach((b) => { b.disabled = false; });
    }
  }

  $("start-mic").addEventListener("click", () => start(true));
  $("start-demo").addEventListener("click", () => start(false));

  // A phone may pause the sound when the page goes to the background.
  document.addEventListener("pointerdown", () => {
    if (ctx && ctx.state !== "running" && ctx.state !== "closed") ctx.resume();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && ctx && ctx.state === "suspended") ctx.resume();
  });

  // ------------------------------------------------------------ the page's api

  const api = {
    boot: async () => {
      await started;
      const [settings, state] = await Promise.all([api.settings(), api.state()]);
      return { settings, state, ui: { octave: 4 } };
    },
    settings: async () => withSettings(await toWorklet("settings")),
    state: async () => withState(await toWorklet("state")),
    save: () => Promise.resolve(null),
    record: () => toggleRecord(),
    open_takes: () => Promise.resolve(false),
    open_privacy: () => useDemo().then(() => true),
    set_input: async (v) => { await setInput(v); return api.settings(); },
    set_output: () => api.settings(),
    set_in_channel: () => api.settings(),
    set_midi: async (v) => {
      shell.midi = v;
      if (v && !midiAccess) await connectMidi();
      return api.settings();
    },
  };
  for (const m of ["send", "all_notes_off", "panic", "resume", "set_value", "set_path", "set_key",
    "set_scale", "set_snap", "set_bypass"]) {
    api[m] = (...args) => toWorklet(m, args);
  }
  for (const m of ["reset_controls", "set_controller", "set_mode"]) {
    api[m] = async (...args) => withSettings(await toWorklet(m, args));
  }
  window.pywebview = { api, web: true };

  // MIDI that was allowed before connects by itself.
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: "midi" }).then((p) => {
      if (p.state === "granted") connectMidi();
    }, () => {});
  }
})();
