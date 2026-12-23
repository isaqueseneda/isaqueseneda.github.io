import * as THREE from "three";
/* Turn an object any way round by dragging, like holding it: no poles, no limits. It keeps spinning a little when let go. */
export function grab(el, obj, { idle = false, onTap } = {}) {
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let id = null, px = 0, py = 0, vx = 0, vy = 0, travel = 0, t0 = 0, touched = false, lastMove = 0, moved = false;
  const by = (dx, dy) => { obj.quaternion.premultiply(q.setFromAxisAngle(Y, dx)).premultiply(q.setFromAxisAngle(X, dy)).normalize(); moved = true; };
  const down = (e) => { if (id !== null || e.button > 0) return; id = e.pointerId; el.setPointerCapture(id); px = e.clientX; py = e.clientY; vx = vy = travel = 0; t0 = lastMove = e.timeStamp; touched = true; el.style.cursor = "grabbing"; };
  const move = (e) => {
    if (e.pointerId !== id) return;
    const k = 4.2 / Math.max(220, Math.min(el.clientWidth, el.clientHeight)), dx = (e.clientX - px) * k, dy = (e.clientY - py) * k, dt = Math.max(8, e.timeStamp - lastMove) / 1000;
    travel += Math.hypot(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; lastMove = e.timeStamp;
    vx += (dx / dt - vx) * 0.35; vy += (dy / dt - vy) * 0.35; by(dx, dy);
  };
  const up = (e) => { if (e.pointerId !== id) return; id = null; el.style.cursor = "grab"; if (e.timeStamp - lastMove > 90 || calm.matches) vx = vy = 0; if (e.type === "pointerup" && travel < 6 && e.timeStamp - t0 < 400) { vx = vy = 0; onTap && onTap(e); } };
  const ev = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up }; Object.entries(ev).forEach(([k, f]) => el.addEventListener(k, f));
  return {
    step(dt) {
      if (id === null) {
        if (Math.hypot(vx, vy) > 0.02) { by(vx * dt, vy * dt); const f = Math.exp(-2.6 * dt); vx *= f; vy *= f; }
        else if (idle && !touched && !calm.matches) by(0.35 * dt, 0);
      }
      const m = moved; moved = false; return m;
    },
    halt() { vx = vy = 0; touched = true; }, dispose() { Object.entries(ev).forEach(([k, f]) => el.removeEventListener(k, f)); },
  };
}
