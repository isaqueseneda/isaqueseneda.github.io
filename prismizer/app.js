// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 the Open Prismizer contributors
//
// The page. It draws what the Python session reports and sends it what you
// play. Notes go out one batch at a time, so a note-off can never overtake
// its note-on; the state is polled about thirty times a second.

(() => {
  "use strict";

  // Physical key positions, so the layout stays a piano on any keyboard
  // language. The same mapping as Logic's Musical Typing.
  const PLAY_CODES = {
    KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8,
    KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15,
    Semicolon: 16, Quote: 17,
  };
  const LETTER = {
    0: "A", 1: "W", 2: "S", 3: "E", 4: "D", 5: "F", 6: "T", 7: "G", 8: "Y",
    9: "H", 10: "U", 11: "J", 12: "K", 13: "O", 14: "L", 15: "P", 16: ";", 17: "'",
  };
  const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const WHITE = new Set([0, 2, 4, 5, 7, 9, 11]);
  const LOW = 36; // C2
  const HIGH = 95; // B6
  const OCT_MIN = 2;
  const OCT_MAX = 5;
  const GROUPS = {
    "g-mix": ["gate_db", "lead", "wet", "dry"],
    "g-tune": ["glide_ms"],
    "g-choir": ["stack", "detune_cents", "spread"],
    "g-tone": ["formant", "formant_track"],
    "g-touch": ["attack_ms", "release_ms", "aftertouch_mix", "velocity_sens",
      "pressure_curve", "vibrato_cents", "vibrato_rate"],
    "g-levels": ["in_gain", "pitch_comp", "out_gain"],
  };
  const MIXES = new Set(["lead", "wet", "dry"]);
  const GATE_OFF = -70; // the gate's lowest setting, which turns it off
  const RAYS = ["var(--ray1)", "var(--ray2)", "var(--ray3)", "var(--ray4)"];
  const SCALE_LABEL = (s) => s.replace(/_/g, " ");

  const $ = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  let api = null;
  let settings = null;
  let state = {};
  let octave = 4;
  let played = false; // any note yet: hides the first-run hint
  let silentSince = null;
  const knobs = new Map();
  const keyEls = new Map(); // midi -> element
  const pressed = new Map(); // key code -> the note it started
  const pointerNotes = new Map(); // pointer id -> note
  const colorOf = new Map(); // sounding note -> ray index
  let nextColor = 0;

  // ------------------------------------------------------------ bridge

  function waitForApi() {
    return new Promise((resolve) => {
      if (/[?&](demo|preview)\b/.test(location.search)) {
        resolve(previewBackend());
        return;
      }
      let done = false;
      const ready = () => {
        if (done || !window.pywebview || !window.pywebview.api || !window.pywebview.api.boot) return;
        done = true;
        resolve(window.pywebview.api);
      };
      window.addEventListener("pywebviewready", ready);
      ready();
      // Opened in a plain browser: a stand-in backend keeps the page alive.
      setTimeout(() => {
        if (!done) {
          done = true;
          resolve(previewBackend());
        }
      }, 1500);
    });
  }

  function call(name, ...args) {
    return Promise.resolve()
      .then(() => api[name](...args))
      .catch((err) => {
        message(String((err && err.message) || err));
        return null;
      });
  }

  // One batch in flight at a time: ordering is the whole point.
  const outbox = [];
  let sending = false;
  function send(event) {
    outbox.push(event);
    pump();
  }
  function pump() {
    if (sending || outbox.length === 0) return;
    sending = true;
    const batch = outbox.splice(0, outbox.length);
    Promise.resolve()
      .then(() => api.send(batch))
      .catch(() => {})
      .then(() => {
        sending = false;
        pump();
      });
  }
  function noteOn(note) {
    played = true;
    send(["on", note, 100]);
  }
  function noteOff(note) {
    send(["off", note, 0]);
  }

  // ------------------------------------------------------------- knobs

  function fmt(name, v) {
    switch (name) {
      case "gate_db": return v <= GATE_OFF ? "off" : `${Math.round(v)} dB`;
      case "glide_ms": return v <= 0 ? "snap" : `${Math.round(v)} ms`;
      case "stack": return `${v} voice${v > 1 ? "s" : ""}`;
      case "detune_cents": return `${Math.round(v)} cents`;
      case "spread": return `${Math.round(v * 100)}%`;
      case "aftertouch_mix":
        if (v <= 0) return "volume";
        if (v >= 1) return "vibrato";
        return `${Math.round(v * 100)}% vib`;
      case "attack_ms":
      case "release_ms": return `${Math.round(v)} ms`;
      case "vibrato_cents": return v <= 0 ? "off" : `${Math.round(v)} cents`;
      case "vibrato_rate": return `${v.toFixed(1)} Hz`;
      case "in_gain": return `${v.toFixed(1)}x`;
      case "pitch_comp": return v <= 0 ? "off" : v.toFixed(2);
      default: return v.toFixed(2);
    }
  }

  class Knob {
    constructor(spec, parent) {
      this.spec = spec;
      this.value = settings.values[spec.name];
      this.timer = null;
      this.pending = null;
      const el = document.createElement("div");
      el.className = "knob";
      el.tabIndex = 0;
      el.setAttribute("role", "slider");
      el.setAttribute("aria-label", spec.label);
      el.setAttribute("aria-valuemin", spec.lo);
      el.setAttribute("aria-valuemax", spec.hi);
      el.title = `${spec.label}: ${spec.hint}. Drag, scroll or use the arrow keys; double-click to reset.`;
      el.innerHTML = '<span class="dial"></span><span class="k-name"></span><span class="k-val"></span>';
      el.querySelector(".k-name").textContent = spec.label;
      this.el = el;
      this.dial = el.querySelector(".dial");
      this.valEl = el.querySelector(".k-val");
      if (MIXES.has(spec.name)) {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = "k-switch";
        sw.addEventListener("pointerdown", (e) => e.stopPropagation());
        sw.addEventListener("click", (e) => {
          e.stopPropagation();
          this.toggle();
        });
        el.appendChild(sw);
        this.sw = sw;
      }
      parent.appendChild(el);
      this.bind();
      this.draw();
    }

    get off() {
      return MIXES.has(this.spec.name) && settings.paths_off[this.spec.name];
    }

    draw() {
      const { lo, hi } = this.spec;
      this.dial.style.setProperty("--v", ((this.value - lo) / (hi - lo)).toFixed(4));
      this.valEl.textContent = fmt(this.spec.name, this.value);
      this.el.setAttribute("aria-valuenow", this.value);
      this.el.classList.toggle("off", !!this.off);
      if (this.sw) this.sw.textContent = this.off ? "Off" : "On";
    }

    quantise(v) {
      const { lo, hi, step, integer } = this.spec;
      v = clamp(v, lo, hi);
      if (integer) return Math.round(v);
      const q = Math.round((v - lo) / (step / 10)) * (step / 10) + lo;
      return Math.round(q * 1e4) / 1e4;
    }

    set(v, immediate) {
      v = this.quantise(v);
      if (v === this.value && !this.off) return;
      this.value = v;
      settings.values[this.spec.name] = v;
      if (MIXES.has(this.spec.name)) settings.paths_off[this.spec.name] = false;
      this.draw();
      this.pending = v;
      if (immediate) this.flush();
      else if (!this.timer) this.timer = setTimeout(() => this.flush(), 35);
    }

    flush() {
      clearTimeout(this.timer);
      this.timer = null;
      if (this.pending === null) return;
      const v = this.pending;
      this.pending = null;
      call("set_value", this.spec.name, v);
      persistSoon();
    }

    toggle() {
      const name = this.spec.name;
      const on = !!settings.paths_off[name];
      settings.paths_off[name] = !on;
      this.draw();
      call("set_path", name, on);
      persistSoon();
    }

    bind() {
      const el = this.el;
      let start = null;
      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        el.focus();
        el.setPointerCapture(e.pointerId);
        start = { y: e.clientY, v: this.value };
        e.preventDefault();
      });
      el.addEventListener("pointermove", (e) => {
        if (!start) return;
        const { lo, hi } = this.spec;
        const fine = e.shiftKey ? 6 : 1;
        this.set(start.v + ((start.y - e.clientY) / (180 * fine)) * (hi - lo));
      });
      const end = () => {
        if (!start) return;
        start = null;
        this.flush();
      };
      el.addEventListener("pointerup", end);
      el.addEventListener("pointercancel", end);
      el.addEventListener("wheel", (e) => {
        e.preventDefault();
        const dir = e.deltaY < 0 ? 1 : -1;
        this.set(this.value + dir * this.spec.step * (e.shiftKey ? 0.25 : 1));
      }, { passive: false });
      el.addEventListener("dblclick", () => this.set(this.spec.default, true));
      el.addEventListener("keydown", (e) => {
        const { step, coarse, lo, hi } = this.spec;
        const by = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step,
          PageUp: coarse, PageDown: -coarse }[e.key];
        if (by !== undefined) {
          e.preventDefault();
          e.stopPropagation();
          this.set(this.value + (e.shiftKey ? by / 4 : by), true);
        } else if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          this.set(e.key === "Home" ? lo : hi, true);
        }
      });
    }
  }

  function buildKnobs() {
    const specs = new Map(settings.knobs.map((k) => [k.name, k]));
    for (const [group, names] of Object.entries(GROUPS)) {
      const parent = $(group);
      for (const name of names) {
        const spec = specs.get(name);
        if (spec) knobs.set(name, new Knob(spec, parent));
      }
    }
    // The tune group: key, scale and snap sit before the retune knob.
    const tune = $("g-tune");
    const snap = document.createElement("button");
    snap.type = "button";
    snap.className = "toggle";
    snap.id = "snap";
    snap.setAttribute("role", "switch");
    snap.title = "Also force the notes you play into the key";
    snap.innerHTML = "<i></i><span>Snap notes</span>";
    snap.addEventListener("click", () => {
      settings.snap = !settings.snap;
      drawTune();
      call("set_snap", settings.snap);
      persistSoon();
    });
    const field = document.createElement("label");
    field.className = "field";
    field.innerHTML = "<span>Played notes</span>";
    field.appendChild(snap);
    tune.insertBefore(field, knobs.get("glide_ms").el);
  }

  function redrawKnobs() {
    for (const knob of knobs.values()) {
      knob.value = settings.values[knob.spec.name];
      knob.draw();
    }
  }

  // ------------------------------------------------------------- tune

  function fillSelect(sel, options, value) {
    sel.innerHTML = "";
    for (const [val, label] of options) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = label;
      sel.appendChild(opt);
    }
    sel.value = value;
  }

  function buildTune() {
    fillSelect($("key"), [["", "Off"], ...settings.roots.map((r) => [r, r])], settings.key || "");
    fillSelect($("scale"), settings.scales.map((s) => [s, SCALE_LABEL(s)]), settings.scale);
    $("key").title = "The key your tuned lead snaps to. Off = the nearest semitone.";
    $("key").addEventListener("change", (e) => {
      settings.key = e.target.value || null;
      drawTune();
      call("set_key", settings.key);
      persistSoon();
    });
    $("scale").addEventListener("change", (e) => {
      settings.scale = e.target.value;
      call("set_scale", settings.scale);
      persistSoon();
    });
    drawTune();
  }

  function drawTune() {
    $("key").value = settings.key || "";
    $("scale").value = settings.scale;
    $("scale").disabled = !settings.key;
    const snap = $("snap");
    if (snap) {
      snap.setAttribute("aria-checked", settings.snap && settings.key ? "true" : "false");
      snap.disabled = !settings.key;
      snap.style.opacity = settings.key ? "" : "0.5";
    }
  }

  // ------------------------------------------------------------- piano

  function buildPiano() {
    const piano = $("piano");
    piano.innerHTML = "";
    keyEls.clear();
    const whites = [];
    for (let m = LOW; m <= HIGH; m++) if (WHITE.has(m % 12)) whites.push(m);
    const W = whites.length;
    piano.style.setProperty("--bw", `calc((100% - ${(W - 1) * 2}px) / ${W} * 0.62)`);
    for (const m of whites) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "wk";
      el.innerHTML = '<span class="nn"></span><span class="kb"></span>';
      el.querySelector(".nn").textContent = m % 12 === 0 ? noteName(m) : "";
      piano.appendChild(el);
      keyEls.set(m, el);
    }
    for (let m = LOW; m <= HIGH; m++) {
      if (WHITE.has(m % 12)) continue;
      const right = whites.indexOf(m + 1);
      const el = document.createElement("button");
      el.type = "button";
      el.className = "bk";
      el.style.left = `calc(${right} * (100% + 2px) / ${W} - 1px)`;
      el.innerHTML = '<span class="kb"></span>';
      piano.appendChild(el);
      keyEls.set(m, el);
    }
    for (const [m, el] of keyEls) {
      el.dataset.note = m;
      el.tabIndex = -1;
      el.setAttribute("aria-label", noteName(m));
      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* not capturable */ }
        pointerNotes.set(e.pointerId, m);
        el.classList.add("down");
        noteOn(m);
      });
      const up = (e) => {
        const note = pointerNotes.get(e.pointerId);
        if (note === undefined) return;
        pointerNotes.delete(e.pointerId);
        const keyEl = keyEls.get(note);
        if (keyEl) keyEl.classList.remove("down");
        noteOff(note);
      };
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("lostpointercapture", up);
    }
    labelPiano();
  }

  function labelPiano() {
    const base = 12 * (octave + 1);
    for (const [m, el] of keyEls) {
      const off = m - base;
      const mapped = off >= 0 && off <= 17;
      el.classList.toggle("mapped", mapped);
      el.querySelector(".kb").textContent = mapped ? LETTER[off] : "";
    }
    $("octave").textContent = `Octave ${octave} · Z and X to change`;
  }

  function drawPiano() {
    const sounding = new Set(state.sounding || []);
    const held = new Set(state.held || []);
    for (const note of [...colorOf.keys()]) if (!sounding.has(note)) colorOf.delete(note);
    for (const note of state.sounding || []) {
      if (!colorOf.has(note)) {
        colorOf.set(note, nextColor % RAYS.length);
        nextColor += 1;
      }
    }
    if (sounding.size === 0) nextColor = 0;
    const sungNote = state.voiced && state.f0 > 0 ? Math.round(69 + 12 * Math.log2(state.f0 / 440)) : null;
    for (const [m, el] of keyEls) {
      const lit = sounding.has(m);
      el.classList.toggle("lit", lit);
      el.classList.toggle("held-pedal", lit && !held.has(m));
      el.style.setProperty("--c", lit ? RAYS[colorOf.get(m)] : "transparent");
      setMarker(el, "sung", m === sungNote);
      setMarker(el, "lead", m === state.lead_note);
    }
  }

  function setMarker(el, kind, on) {
    let mark = el.querySelector(`.marker.${kind}`);
    if (on && !mark) {
      mark = document.createElement("span");
      mark.className = `marker ${kind}`;
      el.appendChild(mark);
    } else if (!on && mark) {
      mark.remove();
    }
  }

  // ------------------------------------------------------------- prism

  const SVGNS = "http://www.w3.org/2000/svg";
  let prismKey = "";
  function svg(tag, attrs, text) {
    const el = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function drawPrism(st) {
    const box = $("prism");
    const tall = box.getBoundingClientRect().height >= 70;
    box.style.visibility = tall ? "" : "hidden";
    const sung = st.voiced && st.note ? st.note : null;
    const leadOn = settings && !settings.paths_off.lead && st.lead_note !== null && st.lead_note !== undefined;
    const notes = (st.sounding || []).slice().sort((a, b) => b - a);
    const key = JSON.stringify([notes, notes.map((n) => colorOf.get(n)), sung, leadOn ? st.lead_note : null]);
    box.classList.toggle("quiet", !sung);
    if (key === prismKey || !tall) return;
    prismKey = key;
    box.innerHTML = "";
    const cy = 85;
    box.appendChild(svg("text", { x: 60, y: cy - 16, class: "voice" }, sung ? `your voice  ${sung}` : "sing"));
    // The voice is a waveform while you sing, settling as it reaches the glass.
    let d = `M60 ${cy}`;
    for (let x = 62; x <= 474; x += 3) {
      const settle = sung ? Math.max(0, 1 - (x - 60) / 414) : 0;
      d += ` L${x} ${(cy - 14 * settle * Math.sin((2 * Math.PI * (x - 60)) / 58)).toFixed(1)}`;
    }
    box.appendChild(svg("path", { d, class: "beam voice", fill: "none" }));
    box.appendChild(svg("polygon", { points: "500,20 450,150 550,150", class: "glass" }));
    box.appendChild(svg("line", { x1: 476, y1: cy, x2: 524, y2: cy - 2, class: "inner" }));
    const rays = notes.map((n) => ({ label: noteName(n), color: RAYS[colorOf.get(n) || 0], lead: false, midi: n }));
    if (leadOn) {
      rays.push({ label: `lead ${noteName(st.lead_note)}`, lead: true, midi: st.lead_note });
      rays.sort((a, b) => b.midi - a.midi);
    }
    const n = rays.length;
    const step = n > 1 ? Math.min(30, 132 / (n - 1)) : 0;
    rays.forEach((ray, i) => {
      const y = cy + (i - (n - 1) / 2) * step;
      const startY = cy - 4 + (n > 1 ? (8 * i) / (n - 1) : 4);
      const attrs = { x1: 526, y1: startY, x2: 900, y2: y, class: ray.lead ? "ray lead" : "ray" };
      if (!ray.lead) attrs.stroke = "currentColor";
      const line = svg("line", attrs);
      if (!ray.lead) line.style.color = ray.color;
      box.appendChild(line);
      box.appendChild(svg("text", { x: 914, y: y + 4.5, class: "note" }, ray.label));
    });
  }

  function setOctave(next) {
    octave = clamp(next, OCT_MIN, OCT_MAX);
    labelPiano();
    persistSoon();
  }

  // --------------------------------------------------------- keyboard

  function releaseKeys() {
    for (const note of pressed.values()) {
      noteOff(note);
      const el = keyEls.get(note);
      if (el) el.classList.remove("down");
    }
    pressed.clear();
  }

  function releaseAll() {
    releaseKeys();
    for (const note of pointerNotes.values()) noteOff(note);
    pointerNotes.clear();
    for (const el of keyEls.values()) el.classList.remove("down");
  }

  function typing(target) {
    return target && (target.tagName === "SELECT" || target.tagName === "INPUT" || target.tagName === "TEXTAREA");
  }

  window.addEventListener("keydown", (e) => {
    // macOS sends no key-up for a key let go while Cmd is down, so a held
    // note would stick: Cmd releases the keyboard's notes. Cmd shortcuts
    // belong to the system, so they pass through.
    if (e.key === "Meta" || e.metaKey) {
      releaseKeys();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (!$("help").hidden || !$("drawer").hidden) closeOverlays();
      else if (typing(e.target)) e.target.blur();
      else call("panic");
      return;
    }
    if (typing(e.target)) return;
    // Any key the page leaves unhandled makes macOS play its error sound, and
    // fast playing hits stray keys all the time. So every other key is claimed
    // here, used or not. Tab still moves between the controls.
    if (e.key !== "Tab") e.preventDefault();
    if (e.ctrlKey || e.altKey) return;
    if (e.key === "?") {
      if (!e.repeat) toggleHelp();
      return;
    }
    if (e.shiftKey) {
      if (e.repeat) return;
      if (e.code === "KeyR") record();
      else if (e.code === "KeyB") bypass();
      else if (e.code === "KeyL" && knobs.get("lead")) knobs.get("lead").toggle();
      return;
    }
    const off = PLAY_CODES[e.code];
    if (off !== undefined) {
      if (e.repeat || pressed.has(e.code)) return;
      const note = 12 * (octave + 1) + off;
      pressed.set(e.code, note);
      const el = keyEls.get(note);
      if (el) el.classList.add("down");
      noteOn(note);
      return;
    }
    if (e.code === "KeyZ") setOctave(octave - 1);
    else if (e.code === "KeyX") setOctave(octave + 1);
    else if (e.code === "Space") call("all_notes_off");
    else if (e.key === "Enter") call("resume"); // does nothing unless muted
  });

  window.addEventListener("keyup", (e) => {
    const note = pressed.get(e.code);
    if (note === undefined) return;
    pressed.delete(e.code);
    const el = keyEls.get(note);
    if (el) el.classList.remove("down");
    noteOff(note);
  });

  // A changed menu gives the keyboard back to the piano.
  document.addEventListener("change", (e) => {
    if (e.target && e.target.tagName === "SELECT") e.target.blur();
  });

  // A key let go while another window has focus never sends keyup.
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseAll();
  });

  // ------------------------------------------------------------ actions

  function record() {
    if (settings && settings.plugin) return; // the host records
    call("record").then((st) => {
      if (st) {
        state = st;
        draw();
      }
    });
  }

  function bypass() {
    settings.bypass = !settings.bypass;
    call("set_bypass", settings.bypass);
  }

  $("btn-record").addEventListener("click", record);
  $("btn-bypass").addEventListener("click", bypass);
  $("btn-panic").addEventListener("click", () => call(state.muted ? "resume" : "panic"));
  $("btn-help").addEventListener("click", toggleHelp);
  $("btn-settings").addEventListener("click", openDrawer);
  $("drawer-close").addEventListener("click", closeOverlays);
  $("scrim").addEventListener("click", closeOverlays);

  function toggleHelp() {
    const help = $("help");
    const show = help.hidden;
    closeOverlays();
    help.hidden = !show;
    $("scrim").hidden = !show;
  }

  function closeOverlays() {
    $("help").hidden = true;
    $("drawer").hidden = true;
    $("scrim").hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  // ------------------------------------------------------------- drawer

  function openDrawer() {
    closeOverlays();
    call("settings").then((s) => {
      if (s) {
        settings = s;
        fillDrawer();
        redrawKnobs();
      }
    });
    fillDrawer();
    $("drawer").hidden = false;
    $("scrim").hidden = false;
  }

  function fillDrawer() {
    const s = settings;
    fillSelect($("s-input"), s.inputs.map((d) => [d.index, d.name]), s.input);
    const channels = [];
    for (let c = 0; c < s.in_channels; c++) channels.push([c, `Channel ${c + 1}`]);
    fillSelect($("s-channel"), channels, s.in_channel);
    fillSelect($("s-output"), s.outputs.map((d) => [d.index, d.name]), s.output);
    fillSelect($("s-mode"), s.modes.map((m) => [m.name, m.name]), s.mode);
    const mode = s.modes.find((m) => m.name === s.mode);
    $("s-mode-desc").textContent = mode ? `${mode.name}: ${mode.desc}` : "";
    const midi = [["all", "All MIDI inputs"], ["", "None"]];
    for (const name of s.midi_available) midi.push([name, name]);
    if (s.midi && s.midi !== "all" && !s.midi_available.includes(s.midi)) {
      midi.push([s.midi, `${s.midi} (not connected)`]);
    }
    fillSelect($("s-midi"), midi, s.midi === null ? "" : s.midi);
    $("s-controller").value = s.controller;
    $("s-takes").textContent = s.takes_dir;
    $("s-version").textContent = `Open Prismizer ${s.version}`;
  }

  function onDrawer(id, fn) {
    $(id).addEventListener("change", (e) => {
      const result = fn(e.target.value);
      Promise.resolve(result).then((s) => {
        if (s && s.values) {
          settings = s;
          fillDrawer();
        }
      });
      persistSoon();
    });
  }
  // "default" follows the system's own choice (where plugged-in headphones go).
  const device = (v) => (v === "demo" || v === "default" ? v : Number(v));
  onDrawer("s-input", (v) => call("set_input", device(v)));
  onDrawer("s-output", (v) => call("set_output", device(v)));
  onDrawer("s-channel", (v) => call("set_in_channel", Number(v)));
  onDrawer("s-mode", (v) => call("set_mode", v));
  onDrawer("s-midi", (v) => call("set_midi", v || null));
  onDrawer("s-controller", (v) => call("set_controller", v));
  $("s-open-takes").addEventListener("click", () => call("open_takes"));
  $("s-reset").addEventListener("click", () => {
    call("reset_controls").then((s) => {
      if (!s) return;
      settings = s;
      redrawKnobs();
      drawTune();
      message("Controls reset to their defaults.");
    });
  });

  // ------------------------------------------------------------- draw

  let localMessage = "";
  let localMessageAt = 0;
  function message(text) {
    localMessage = text;
    localMessageAt = performance.now();
  }

  // Outputs that are speakers by their name: a laptop's own, a monitor's, a TV.
  // Windows calls its headphone jack "Speakers" too, hence the button.
  const SPEAKERS = /speaker|built-in output|internal|hdmi|displayport|\btv\b/i;
  let speakersOkFor = null; // the output someone said is headphones, this launch

  function banner(kind, text, action) {
    const el = $("banner");
    if (!kind) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.className = `banner ${kind}`;
    $("banner-text").textContent = text;
    const btn = $("banner-action");
    if (action) {
      btn.hidden = false;
      btn.textContent = action.label;
      btn.onclick = action.run;
    } else {
      btn.hidden = true;
      btn.onclick = null;
    }
  }

  const QUIET = {
    in_db: -60, in_peak: 0, out_peak: 0, latency_ms: 0, device_ms: 0, held: [], sounding: [],
    voiced: false, f0: 0, note: null, cents: 0, rec_seconds: 0, midi_ports: [], too_low: [],
  };

  function draw() {
    const st = Object.assign({}, QUIET, state);
    // meters
    const inFill = $("in-fill");
    inFill.style.width = `${clamp((st.in_db + 60) / 60, 0, 1) * 100}%`;
    // The gate: a line on the meter at its threshold, and a dim meter while it is shut.
    const gate = settings && settings.values ? settings.values.gate_db : GATE_OFF;
    const gateOn = gate > GATE_OFF;
    const gateEl = $("in-gate");
    gateEl.hidden = !gateOn;
    if (gateOn) gateEl.style.left = `${clamp((gate + 60) / 60, 0, 1) * 100}%`;
    inFill.className = (gateOn && st.gate_open === false ? "gated " : "") +
      (st.in_peak > 0.98 ? "over" : st.in_peak > 0.7 ? "hot" : "");
    $("in-val").textContent = st.in_db <= -59.5 ? "-60 dB" : `${Math.round(st.in_db)} dB`;
    const outFill = $("out-fill");
    outFill.style.width = `${clamp(st.out_peak, 0, 1) * 100}%`;
    outFill.className = st.out_peak > 1 ? "over" : st.out_peak > 0.8 ? "hot" : "";
    $("out-val").textContent = (st.out_peak || 0).toFixed(2);

    // pitch
    const pitch = $("pitch");
    if (st.note) {
      pitch.classList.remove("quiet");
      $("pitch-note").textContent = st.note;
      $("pitch-cents").style.transform = `translateX(${clamp(st.cents || 0, -50, 50) * 0.8}px)`;
      $("pitch-label").textContent = `${st.cents >= 0 ? "+" : ""}${st.cents} cents`;
    } else {
      pitch.classList.add("quiet");
      $("pitch-note").textContent = "\u2014";
      $("pitch-label").textContent = "sing something";
    }
    $("delay").textContent = `${Math.round(st.latency_ms + st.device_ms)} ms`;
    $("delay").parentElement.title =
      `Delay from your voice to your ears: ${st.latency_ms} ms engine + ${st.device_ms} ms audio device`;

    // buttons
    const rec = $("btn-record");
    rec.classList.toggle("on", !!st.recording);
    const secs = Math.floor(st.rec_seconds || 0);
    $("rec-label").textContent = st.recording
      ? `Stop ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "Record";
    const panic = $("btn-panic");
    panic.textContent = st.muted ? "Resume" : "Panic";
    panic.classList.toggle("lit", !!st.muted);
    $("btn-bypass").classList.toggle("lit", !!st.bypass);
    settings.bypass = !!st.bypass;
    $("app").classList.toggle("muted-all", !!st.muted);

    // mic silence: a real microphone always has some noise; exact zero for a
    // while means no permission or the wrong input.
    const now = performance.now();
    if (st.running && st.in_peak === 0) silentSince = silentSince || now;
    else silentSince = null;
    const silent = silentSince !== null && now - silentSince > 3000;

    // Speakers and a microphone together can feed back into a loud howl: say so
    // before anyone plays. Dismissed for this output until the output changes.
    const out = settings.outputs.find((d) => d.index === settings.output);
    const onSpeakers = !settings.plugin && settings.input !== "demo" && out && SPEAKERS.test(out.name);
    if (out && speakersOkFor && out.name !== speakersOkFor) speakersOkFor = null; // another output: ask again

    if (st.error && settings.input !== "demo" && /audio input|microphone/i.test(st.error)) {
      banner("alert", `${st.error}. You can still try it with the built-in demo voice.`,
        { label: "Use the demo voice", run: () => call("set_input", "demo").then((s) => { if (s) settings = s; }) });
    } else if (st.error) {
      banner("alert", st.error, { label: "Settings", run: openDrawer });
    } else if (st.muted) {
      banner("muted", "Muted. Press Enter or Resume to play again.", { label: "Resume", run: () => call("resume") });
    } else if (onSpeakers && speakersOkFor !== out.name) {
      banner("warn", "Headphones on? Sound from the speakers goes back into the microphone and can " +
        "build into a loud howl. Put on headphones before you sing, or keep the volume low.",
      { label: "I'm on headphones", run: () => { speakersOkFor = out.name; draw(); } });
    } else if (silent && settings.input !== "demo" && !settings.plugin) {
      banner("alert", "No sound is coming from the microphone. Check the input in Settings, " +
        "and allow this page to use the microphone (the icon beside the address).",
      { label: "Use the demo voice", run: () => call("open_privacy") });
    } else if (st.bypass) {
      banner("", "Bypass: you are hearing your untreated voice.", { label: "Turn off", run: bypass });
    } else if (st.too_low && st.too_low.length) {
      banner("", `${st.too_low.map(noteName).join(" ")} is more than an octave below your voice and may sound thin. Sing lower or play higher.`);
    } else {
      banner(null);
    }

    // keyboard
    drawPiano();
    drawPrism(st);
    const held = (st.sounding || []).map(noteName).join("  ");
    $("held").innerHTML = held
      ? `Held <b></b>${st.sustain ? " · pedal down" : ""}` : "Nothing held";
    if (held) $("held").querySelector("b").textContent = held;
    if (!played && !(st.sounding || []).length) {
      $("hint").textContent = st.voiced
        ? "Now hold keys A to ' to hear your voice as the chord"
        : "Sing, and hold keys A to ' (or play a MIDI keyboard)";
    } else {
      $("hint").textContent = "";
    }
    if ((st.sounding || []).length) played = true;

    // status line
    const ins = settings.inputs.find((d) => d.index === settings.input);
    const outs = settings.outputs.find((d) => d.index === settings.output);
    const midi = st.midi_ports && st.midi_ports.length ? st.midi_ports.join(", ") : "none";
    $("io").textContent = settings.plugin
      ? "Voice from the track, notes from the host's MIDI"
      : `In: ${ins ? ins.name : "none"}${settings.in_channels > 1 ? `, channel ${settings.in_channel + 1}` : ""}` +
        `  \u00b7  Out: ${outs ? outs.name : "none"}  \u00b7  MIDI: ${midi}`;
    let text = "";
    let showTake = false;
    if (localMessage && now - localMessageAt < 6000) {
      text = localMessage;
    } else if (st.rec_error) {
      text = st.rec_error;
    } else if (st.status) {
      text = st.status;
      showTake = !!st.last_take && /^Saved/.test(st.status);
    }
    // Rebuilt only when it changes, so the Show link stays clickable.
    const key = `${text}|${showTake}`;
    const msgEl = $("message");
    if (msgEl.dataset.key !== key) {
      msgEl.dataset.key = key;
      msgEl.textContent = text;
      if (showTake) {
        const a = document.createElement("a");
        a.textContent = "  Show";
        a.onclick = () => call("open_takes");
        msgEl.appendChild(a);
      }
    }
  }

  // ------------------------------------------------------------- polling

  // A timer rather than animation frames: frames stop whenever the window is
  // covered, and the state must stay current for the keys that depend on it.
  let polling = false;
  function poll() {
    if (polling) return;
    polling = true;
    Promise.resolve()
      .then(() => api.state())
      .then((st) => {
        if (st) {
          state = st;
          draw();
        }
      })
      .catch(() => {})
      .then(() => {
        polling = false;
      });
  }

  // ------------------------------------------------------------ persist

  let persistTimer = null;
  function persistSoon() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => call("save", { octave }), 600);
  }

  // --------------------------------------------------------------- boot

  async function boot() {
    api = await waitForApi();
    let booted;
    try {
      booted = await api.boot();
    } catch (err) {
      document.body.textContent = `Open Prismizer could not start: ${err && err.message ? err.message : err}`;
      return;
    }
    settings = booted.settings;
    state = booted.state || {};
    // Inside a plugin (settings.plugin) the host owns the devices, MIDI and recording.
    document.documentElement.classList.toggle("in-plugin", !!settings.plugin);
    octave = clamp((booted.ui && booted.ui.octave) || 4, OCT_MIN, OCT_MAX);
    buildKnobs();
    buildTune();
    buildPiano();
    draw();
    $("app").classList.remove("booting");
    setInterval(poll, 33);
  }

  // ----------------------------------------------------------- preview
  // Opened in a plain browser there is no Python behind the page. This
  // stand-in fakes a singer drifting around A3 so the design can be judged.

  function previewBackend() {
    const knobSpecs = [
      ["gate_db", "Gate", -70, -10, 1, 5, -70],
      ["lead", "Lead", 0, 2, 0.05, 0.25, 0.7], ["wet", "Harmony", 0, 2, 0.05, 0.25, 1],
      ["dry", "Dry", 0, 2, 0.05, 0.25, 0], ["glide_ms", "Retune", 0, 400, 5, 25, 0],
      ["stack", "Per note", 1, 6, 1, 1, 1, true], ["detune_cents", "Detune", 0, 50, 1, 5, 7],
      ["spread", "Width", 0, 1, 0.05, 0.25, 0.6], ["formant", "Formant", 0.5, 2, 0.02, 0.1, 1],
      ["formant_track", "Formant follow", 0, 1, 0.1, 0.25, 0.6], ["attack_ms", "Attack", 0, 200, 1, 10, 0],
      ["release_ms", "Release", 5, 800, 5, 25, 5], ["aftertouch_mix", "Pressure", 0, 1, 0.05, 0.2, 0.2],
      ["velocity_sens", "Touch", 0, 1, 0.1, 0.25, 0.7], ["pressure_curve", "Pressure curve", 0.5, 4, 0.25, 1, 2],
      ["vibrato_cents", "Vibrato", 0, 100, 5, 20, 35], ["vibrato_rate", "Vibrato rate", 2, 9, 0.25, 1, 5.5],
      ["in_gain", "Input", 0.1, 8, 0.1, 0.5, 1], ["pitch_comp", "Pitch comp", 0, 2, 0.1, 0.25, 1],
      ["out_gain", "Output", 0, 2, 0.05, 0.25, 1],
    ];
    const s = {
      version: "preview",
      values: {},
      paths_off: { lead: true, wet: false, dry: false },
      key: "A", scale: "minor", snap: false, bypass: false, controller: "keyboard", mode: "live",
      modes: [{ name: "live", desc: "the default for playing. Low voices welcome, about 20 ms." }],
      inputs: [{ index: 0, name: "Built-in Microphone", channels: 1 }],
      outputs: [{ index: 1, name: "Headphones" }],
      input: 0, output: 1, in_channel: 0, in_channels: 1, midi: "all", midi_available: [],
      takes_dir: "",
      roots: NAMES.slice(),
      scales: ["major", "minor", "pentatonic", "minor_pentatonic", "dorian", "mixolydian",
        "lydian", "phrygian", "harmonic_minor", "chromatic"],
      knobs: knobSpecs.map(([name, label, lo, hi, step, coarse, def, integer]) => ({
        name, label, lo, hi, step, coarse, default: def, integer: !!integer, unit: "", hint: label,
      })),
    };
    for (const k of s.knobs) s.values[k.name] = k.default;
    const params = new URLSearchParams(location.search);
    const demo = params.has("demo");
    const held = new Set(demo ? [48, 55, 62, 64] : []);
    let muted = false;
    let recording = 0;
    const t0 = performance.now();
    const ok = (v) => Promise.resolve(v);
    const api = {
      boot: () => api.state().then((st) => ({ settings: s, ui: { octave: demo ? 3 : 4 }, state: st })),
      settings: () => ok(s),
      state: () => {
        const t = (performance.now() - t0) / 1000;
        const f0 = 220 * Math.pow(2, (Math.sin(t * 0.7) * 14 + 4) / 1200);
        const midi = 69 + 12 * Math.log2(f0 / 440);
        return ok({
          running: true, f0, note: noteName(Math.round(midi)), cents: Math.round((midi - Math.round(midi)) * 100),
          voiced: true, confidence: 0.97, held: [...held].sort((a, b) => a - b),
          sounding: [...held].sort((a, b) => a - b), sustain: false, voices: held.size,
          lead_note: s.paths_off.lead ? null : 57, too_low: [],
          in_db: -18 + Math.sin(t * 3) * 3, in_peak: 0.3, out_peak: held.size ? 0.55 + Math.sin(t * 2) * 0.1 : 0,
          latency_ms: 20.5, device_ms: 11.6, xruns: 0, muted, bypass: s.bypass,
          recording: recording > 0, rec_seconds: recording ? (performance.now() - recording) / 1000 : 0,
          rec_error: null, last_take: null, midi_ports: [], midi_count: 0, midi_last: "-",
          midi_error: null, status: "", error: null,
        });
      },
      send: (events) => {
        for (const [kind, note] of events) {
          if (muted) break;
          if (kind === "on") held.add(note);
          else if (kind === "off") held.delete(note);
        }
        return ok(null);
      },
      set_value: (name, v) => { s.values[name] = v; if (name in s.paths_off) s.paths_off[name] = false; return ok(v); },
      set_path: (name, on) => { s.paths_off[name] = !on; return ok(null); },
      set_key: (k) => { s.key = k; return ok(null); },
      set_scale: (v) => { s.scale = v; return ok(null); },
      set_snap: (v) => { s.snap = v; return ok(null); },
      set_bypass: (v) => { s.bypass = v; return ok(null); },
      set_controller: (v) => { s.controller = v; return ok(s); },
      set_mode: (v) => { s.mode = v; return ok(s); },
      set_input: () => ok(s), set_output: () => ok(s), set_in_channel: () => ok(s), set_midi: () => ok(s),
      all_notes_off: () => { held.clear(); return ok(null); },
      panic: () => { muted = true; held.clear(); return ok(null); },
      resume: () => { muted = false; return ok(null); },
      record: () => { recording = recording ? 0 : performance.now(); return ok(null); },
      open_takes: () => ok(true), open_privacy: () => ok(true), save: () => ok(null),
      reset_controls: () => { for (const k of s.knobs) s.values[k.name] = k.default; return ok(s); },
    };
    return api;
  }

  boot();
})();
