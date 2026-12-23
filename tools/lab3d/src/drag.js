// Dragging sideways, shared by every project page: mouse, one finger (up and down still scrolls the page) or two fingers.
// on: start(), move(dx, seconds), end(threw), tap()
export function drag(el, on) {
  let id = null, x = 0, y = 0, t = 0, far = 0, two = false, moved = 0, still = 0; const off = new AbortController(), o = { signal: off.signal }, now = (e) => e.timeStamp;
  const begin = (px, e) => { x = px; t = now(e); far = 0; }, go = (px, e) => { const dx = px - x, dt = Math.max(8, now(e) - t) / 1000, was = far; far += Math.abs(dx); if (far < 6) { x = px; return false; } if (was < 6) on.start?.(); x = px; t = now(e); if (dx) still = t; on.move(dx, dt); return true; };
  const finish = (e) => { if (far >= 6) { moved = now(e); on.end?.(now(e) - still < 90); } far = 0; };
  el.addEventListener("pointerdown", (e) => { if (e.button || id !== null || two || e.target.closest("button")) return; id = e.pointerId; begin(e.clientX, e); }, o);
  el.addEventListener("pointermove", (e) => { if (e.pointerId === id && !two && go(e.clientX, e)) try { el.setPointerCapture(id); } catch {} }, o);
  const up = (e) => { if (e.pointerId !== id) return; id = null; if (!two) finish(e); }; el.addEventListener("pointerup", up, o); el.addEventListener("pointercancel", up, o);
  const mid = (e) => (e.touches[0].clientX + e.touches[1].clientX) / 2; // two fingers: turn, instead of zooming the page
  el.addEventListener("touchstart", (e) => { if (e.touches.length !== 2) return; e.preventDefault(); two = true; begin(mid(e), e); }, { ...o, passive: false });
  el.addEventListener("touchmove", (e) => { if (!two) return; if (e.cancelable) e.preventDefault(); if (e.touches.length === 2) go(mid(e), e); }, { ...o, passive: false });
  const lift = (e) => { if (two && e.touches.length < 2) { finish(e); moved = now(e); if (!e.touches.length) { two = false; id = null; } } }; el.addEventListener("touchend", lift, o); el.addEventListener("touchcancel", lift, o);
  el.addEventListener("dragstart", (e) => e.preventDefault(), o);
  el.addEventListener("click", (e) => { if (e.target.closest("button")) return; if (moved && now(e) - moved < 400) { moved = 0; e.preventDefault(); e.stopPropagation(); return; } on.tap?.(e); }, o);
  return () => off.abort();
}
