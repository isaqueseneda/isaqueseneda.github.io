// ShieldFont's project page. Its two panels are drawn by the browser itself (.sf3d in the CSS), so its 3D mode needs no loading:
// drag to turn them round a shared upright axis, click to slide them apart and together again.
import { drag } from "./drag.js";
export function panels(el) {
  const p = el.querySelector(".sf3d"); if (!p || el.dataset.ready) return; el.dataset.ready = "1"; let yaw = 0, speed = 0, raf = 0, last = 0, held = false, on = false;
  const open = Object.assign(document.createElement("button"), { type: "button", className: "lab-open", textContent: "Turn it in 3D" }); el.append(open); el.tabIndex = 0;
  const draw = () => { p.style.setProperty("--yaw", yaw + "deg"); p.style.setProperty("--k", Math.min(1, (1 - Math.cos((yaw * Math.PI) / 180)) / 0.25)); p.classList.toggle("sf3d-turned", Math.cos(((yaw - 28) * Math.PI) / 180) < 0); }; // from behind, the dark card is in front and its back is blank
  const tick = (now) => { raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (held) return; if (on) { yaw += speed * dt; speed *= Math.exp(-2.2 * dt); } else { yaw = ((((yaw + 180) % 360) + 360) % 360) - 180; yaw *= Math.exp(-5.5 * dt); if (Math.abs(yaw) < 0.15) yaw = 0; } draw(); if (on ? Math.abs(speed) > 2 : yaw) raf = requestAnimationFrame(tick); };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, enter = () => { on = true; el.classList.add("lab-3d"); open.textContent = "Exit 3D"; }, act = () => { el.classList.toggle("sf3d-apart"); };
  drag(el, { start() { enter(); held = true; speed = 0; }, move(dx, dt) { const k = 320 / Math.max(240, Math.min(el.clientWidth, 700)); yaw += dx * k; speed += ((dx * k) / dt - speed) * 0.4; draw(); }, end(threw) { held = false; if (!threw) speed = 0; go(); }, tap() { if (!on) { enter(); speed = 260; go(); } act(); } });
  open.addEventListener("click", () => { if (on) { on = false; el.classList.remove("lab-3d", "sf3d-apart"); open.textContent = "Turn it in 3D"; } else { enter(); speed = 260; act(); } go(); });
  el.addEventListener("keydown", (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { enter(); speed = k * 140; go(); e.preventDefault(); } else if (e.key === "Enter" && e.target === el) { enter(); act(); } });
}
