// Dragging sideways, shared by every project page: mouse, one finger (up and down still scrolls the page) or two fingers.
// on: start(), move(dx, seconds, dy), end(threw), tap(); on.free(): true where an object can also be tilted, then the mouse may start up or down too
export function drag(el, on) {
  let id = null, x = 0, y = 0, t = 0, far = 0, two = false, moved = 0, still = 0, down = null, tapped = -1e4; const off = new AbortController(), o = { signal: off.signal }, now = (e) => e.timeStamp;
  const begin = (px, e, py) => { x = px; y = py; t = now(e); far = 0; }, go = (px, e, py) => { const dx = px - x, dy = py - y, dt = Math.max(8, now(e) - t) / 1000, was = far; far += Math.abs(dx) + (e.pointerType === "mouse" && on.free?.() ? Math.abs(dy) : 0); if (far < 6) { x = px; y = py; return false; } if (was < 6) on.start?.(); x = px; y = py; t = now(e); if (dx) still = t; on.move(dx, dt, dy); return true; };
  const finish = (e) => { if (far >= 6) { moved = now(e); on.end?.(now(e) - still < 90); } far = 0; };
  el.addEventListener("pointerdown", (e) => { if (e.button || id !== null || two || e.target.closest("button")) return; id = e.pointerId; down = [e.clientX, e.clientY, now(e)]; begin(e.clientX, e, e.clientY); }, o);
  el.addEventListener("pointermove", (e) => { if (e.pointerId === id && !two && go(e.clientX, e, e.clientY)) try { el.setPointerCapture(id); } catch {} }, o);
  const up = (e) => { if (e.pointerId !== id) return; id = null; if (two) return; const tap = e.type === "pointerup" && e.pointerType !== "mouse" && far < 6 && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10 && now(e) - down[2] < 500; finish(e); if (tap) { tapped = now(e); on.tap?.(e); } }; // a finger that lifts: the phone sends its own click later, or not at all when the page changes meanwhile
  el.addEventListener("pointerup", up, o); el.addEventListener("pointercancel", up, o);
  const mid = (e, k = "clientX") => (e.touches[0][k] + e.touches[1][k]) / 2; // two fingers: turn, instead of zooming the page
  el.addEventListener("touchstart", (e) => { if (e.touches.length !== 2) return; e.preventDefault(); two = true; begin(mid(e), e, mid(e, "clientY")); }, { ...o, passive: false });
  el.addEventListener("touchmove", (e) => { if (!two) return; if (e.cancelable) e.preventDefault(); if (e.touches.length === 2) go(mid(e), e, mid(e, "clientY")); }, { ...o, passive: false });
  const lift = (e) => { if (two && e.touches.length < 2) { finish(e); moved = now(e); if (!e.touches.length) { two = false; id = null; } } }; el.addEventListener("touchend", lift, o); el.addEventListener("touchcancel", lift, o);
  el.addEventListener("dragstart", (e) => e.preventDefault(), o);
  el.addEventListener("click", (e) => { if (e.target.closest("button")) return; if (now(e) - tapped < 700) return void e.preventDefault(); if (moved && now(e) - moved < 400) { moved = 0; e.preventDefault(); e.stopPropagation(); return; } on.tap?.(e); }, o);
  return () => off.abort();
}
