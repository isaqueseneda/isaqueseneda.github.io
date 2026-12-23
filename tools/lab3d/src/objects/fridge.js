// The Gaming Fridge (Heineken): built again by hand from images/fridge.png. Real openings with tinted glass, purple light strips, the PC
// seen through the side window, and Heineken bottles on the shelf. Hover: the door swings open and one bottle floats out to you.
import * as THREE from "three";
import { DISTANCE, deg, frame, frost, lathe, lerp, loadImage, paint, part, puff, random } from "../kit.js";
import { bottle } from "./bottle.js";
const W = 10, H = 13.6, D = 10.4, LIFT = 2;
const rr = (s, x, y, w, h, r) => { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
const star = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.4 : r, a = (i * Math.PI) / 5; x[i ? "lineTo" : "moveTo"](cx + q * Math.sin(a), cy - q * Math.cos(a)); } x.closePath(); };

export async function build({ env, base }) {
  const scene = new THREE.Scene(), envMap = (scene.environment = env.studio({ key: 7, rim: 9, fill: 2.4, top: 4 })), g = new THREE.Group(), word = await loadImage(base + "images/3d/lab/heineken-word.webp"); await document.fonts.load('700 40px "JetBrains Mono"').catch(() => {});
  scene.add(new THREE.HemisphereLight("#f2f4ff", "#141414", 0.25)); const key = new THREE.DirectionalLight("#fff4ea", 1.2), rim = new THREE.DirectionalLight("#b9f5c4", 1.6); key.position.set(-4, 5, 5); rim.position.set(5, 3, -4); scene.add(key, rim);
  const phys = (o) => new THREE.MeshPhysicalMaterial({ envMap, ...o }), black = phys({ color: "#0c100e", roughness: 0.42, metalness: 0.35, envMapIntensity: 0.7, normalMap: frost(2) }); black.normalScale.set(0.12, 0.12);
  const inner = phys({ color: "#8f7bb8", roughness: 0.45, envMapIntensity: 0.22 }), gasket = phys({ color: "#070808", roughness: 0.8, envMapIntensity: 0.3 }), glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  const glass = (c, o) => phys({ color: c, roughness: 0.04, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.1 }), add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; }, box = (to, w, h, d, m, x, y, z) => add(to, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const panel = (w, h, hole, depth, bevel = 0.06) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h); s.lineTo(0, h); s.closePath(); if (hole) s.holes.push(rr(new THREE.Path(), ...hole)); return new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 }).translate(-w / 2, 0, bevel); };
  const print = (w, h, k, draw) => { const t = paint(w * k, h * k, (x) => { x.scale(k, k); draw(x); }); return t; };

  // case: four walls round two rooms, the cold one in front and the computer behind
  const bw = 9.3, bh = H + 1.55, zf = D / 2 - 1, zb = -D / 2, dep = zf - zb, mid = zf - 3.5;
  box(g, bw, LIFT - 0.05, dep, black, 0, LIFT / 2, (zf + zb) / 2); box(g, bw, 0.4, dep, black, 0, bh - 0.2, (zf + zb) / 2); box(g, 0.35, bh - LIFT, dep, black, -bw / 2 + 0.175, (bh + LIFT) / 2, (zf + zb) / 2); box(g, bw, bh - LIFT, 0.3, black, 0, (bh + LIFT) / 2, zb + 0.15);
  const sw = { x: 1.55, y: 3.9, w: 6.2, h: 5.9 }, side = add(g, panel(dep, bh - LIFT, [dep - sw.x - sw.w, sw.y - 0.35, sw.w, sw.h, 0.7], 0.35), black, bw / 2 - 0.35, LIFT, (zf + zb) / 2); side.rotation.y = Math.PI / 2; // right wall with its window
  for (const [x, z] of [[-3.6, 3.4], [3.6, 3.4], [-3.6, -4.4], [3.6, -4.4]]) add(g, new THREE.CylinderGeometry(0.5, 0.45, 0.3, 24), gasket, x, -0.14, z);
  // cold room
  const cw = bw - 1.5, cy0 = LIFT + 1.1, cy1 = bh - 1.1, ch = cy1 - cy0, cz = (zf + mid) / 2, cd = zf - mid; box(g, cw, ch, 0.15, inner, 0, (cy0 + cy1) / 2, mid + 0.1); box(g, 0.15, ch, cd, inner, -cw / 2, (cy0 + cy1) / 2, cz); box(g, 0.15, ch, cd, inner, cw / 2, (cy0 + cy1) / 2, cz); box(g, cw, 0.15, cd, inner, 0, cy1, cz); box(g, cw, 0.15, cd, inner, 0, cy0, cz);
  add(g, panel(bw - 0.1, bh - LIFT - 0.3, [0.75 - 0.05, 1.1 - 0.15, cw, ch, 0.5], 0.3), gasket, 0, LIFT + 0.15, zf - 0.32);
  const dots = print(8, 10, 64, (x) => { x.fillStyle = "#a58fd0"; x.fillRect(0, 0, 8, 10); x.fillStyle = "#4b3480"; for (let j = 0; j < 40; j++) for (let i = 0; i < 32; i++) { x.beginPath(); x.arc(0.13 + i * 0.25, 0.13 + j * 0.25, 0.045, 0, 7); x.fill(); } }); add(g, new THREE.PlaneGeometry(cw - 0.2, ch - 0.2), phys({ map: dots, roughness: 0.4, envMapIntensity: 0.4, emissive: "#7a3cff", emissiveIntensity: 0.16 }), 0, (cy0 + cy1) / 2, mid + 0.19);
  const shelfY = cy0 + 0.08, purple = glow("#b45cff", 1.5), pink = glow("#e9c8ff", 1.25); [[-cw / 2 + 0.16, 0.12], [cw / 2 - 0.16, 0.12]].forEach(([x, w]) => box(g, w, ch - 0.6, 0.12, pink, x, (cy0 + cy1) / 2, mid + 0.3)); box(g, cw - 0.4, 0.12, 0.12, pink, 0, cy1 - 0.16, mid + 0.5); box(g, cw - 0.4, 0.1, 0.1, purple, 0, cy1 - 0.16, zf - 0.6);
  const lamp = (c, i, x, y, z, d) => { const l = new THREE.PointLight(c, i, 0, 1.7); l.position.set(x, y, z); g.add(l); lamps.push([l, i, d]); return l; }, lamps = []; lamp("#c79aff", 9, 0, cy1 - 1.2, cz + 0.6); lamp("#b9ffcb", 3.5, -2.4, cy0 + 4, mid + 0.9); lamp("#a24dff", 20, 1.4, 8, (mid + zb) / 2);
  // computer room: board, graphics card, cooler, cables of light
  const pcz = (mid + zb) / 2, pcb = print(4, 9, 64, (x) => { const r = random(4); x.fillStyle = "#1c1030"; x.fillRect(0, 0, 4, 9); for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(${150 + r() * 90},${90 + r() * 70},255,${0.1 + r() * 0.35})`; x.fillRect(r() * 4, r() * 9, r() < 0.5 ? 0.03 : 0.1 + r() * 0.5, r() < 0.5 ? 0.1 + r() * 0.6 : 0.03); } for (let i = 0; i < 26; i++) { x.fillStyle = "#120a1e"; x.fillRect(r() * 3.6, r() * 8.6, 0.15 + r() * 0.35, 0.15 + r() * 0.35); } });
  const mb = add(g, new THREE.PlaneGeometry(mid - zb - 0.4, 9.4), phys({ map: pcb, roughness: 0.5, emissive: "#8a3cff", emissiveMap: pcb, emissiveIntensity: 1.5 }), 1.9, 7.6, pcz); mb.rotation.y = Math.PI / 2;
  const metal = phys({ color: "#2b2438", metalness: 0.8, roughness: 0.3 }), fan = (y, z) => { const t = add(g, new THREE.TorusGeometry(0.95, 0.09, 10, 48), purple, 3.05, y, z); t.rotation.y = Math.PI / 2; const c = add(g, new THREE.CylinderGeometry(1.02, 1.02, 0.5, 40, 1, true), metal, 2.85, y, z); c.rotation.z = Math.PI / 2; const b = new THREE.Group(); for (let i = 0; i < 7; i++) { const p = box(b, 0.05, 0.8, 0.34, metal, 0, 0, 0); p.geometry.translate(0, 0.48, 0); p.rotation.set((i / 7) * Math.PI * 2, 0.5, 0, "XYZ"); } b.position.set(2.95, y, z); g.add(b); return b; };
  const fans = [fan(8.7, -0.6), fan(6.9, -2.5)]; box(g, 1.1, 0.7, 4.4, metal, 2.7, 5.1, -2); box(g, 0.06, 0.1, 4, glow("#6dffa0", 1.2), 3.28, 5.25, -2); for (let i = 0; i < 4; i++) box(g, 0.7, 1.9, 0.14, i % 2 ? purple : metal, 2.6, 8.7, -4.4 + i * 0.32);
  { // purple frame of light just inside the side window, and its tinted pane
    const z0 = zf - sw.x, y0 = LIFT + sw.y - 0.35, t = 0.14, x = bw / 2 - 0.42, zm = z0 - sw.w / 2, ym = y0 + sw.h / 2; [[0.1, t, sw.w - 0.5, zm, y0 + sw.h - 0.16], [0.1, t, sw.w - 0.5, zm, y0 + 0.16]].forEach(([a, b, c, z, y]) => box(g, a, b, c, purple, x, y, z)); [z0 - 0.16, z0 - sw.w + 0.16].forEach((z) => box(g, 0.1, sw.h - 0.5, t, purple, x, ym, z));
    const pane = add(g, new THREE.ShapeGeometry(rr(new THREE.Shape(), -sw.w / 2, -sw.h / 2, sw.w, sw.h, 0.7), 16), glass("#9a4dff", 0.2), bw / 2 - 0.14, ym, zm); pane.rotation.y = Math.PI / 2;
    const halo = add(g, new THREE.PlaneGeometry(sw.w * 1.7, sw.h * 1.7), new THREE.MeshBasicMaterial({ map: puff(), color: "#8a35ff", transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }), bw / 2 + 0.03, ym, zm); halo.rotation.y = Math.PI / 2;
  }
  // printed lines on the side, as on the real one
  const deco = print(dep, bh, 90, (x) => { x.strokeStyle = "#2fe06a"; x.fillStyle = "#e9efe9"; x.lineWidth = 0.035; const L = (...p) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? "lineTo" : "moveTo"](a, b)); x.stroke(); }; L([1, 0.9], [1, 3.2], [1.5, 3.7], [3.2, 3.7]); L([0.5, 4.5], [0.95, 5], [0.95, 10.6], [0.5, 11.2], [0.5, 12.6]); L([dep - 0.7, 4.4], [dep - 0.35, 4.9], [dep - 0.35, 9.4], [dep - 0.7, 10]); for (let i = 0; i < 9; i++) L([0.35, 12.7 + i * 0.16], [0.95, 12.5 + i * 0.16]); x.fillStyle = "#2fe06a"; x.fillRect(6.4, 4.1, 1.5, 0.12); x.fillStyle = "#e9efe9"; x.font = '700 .22px "JetBrains Mono", monospace'; ["POWERED BY", "ICE COLD BEER"].forEach((s, i) => x.fillText(s, 1.35, 1.3 + i * 0.3)); ["GAME OVER FOR", "HOT PCs AND", "HOT BEERS"].forEach((s, i) => x.fillText(s, 5.6, 2.6 + i * 0.3)); });
  const dm = add(g, new THREE.PlaneGeometry(dep, bh), new THREE.MeshBasicMaterial({ map: deco, transparent: true, depthWrite: false, toneMapped: false }), bw / 2 + 0.015, bh / 2, (zf + zb) / 2); dm.rotation.y = Math.PI / 2;
  // foot: power button and ports
  add(g, new THREE.TorusGeometry(0.2, 0.05, 10, 32), glow("#5dff4e", 1.4), -3.3, 1, zf + 0.02); add(g, new THREE.CircleGeometry(0.13, 24), glow("#5dff4e", 0.8), -3.3, 1, zf + 0.02); for (let i = 0; i < 4; i++) box(g, 0.52, 0.16, 0.02, phys({ color: "#5b605d", metalness: 1, roughness: 0.4 }), 1 + i * 0.8, 1, zf + 0.01);

  // door: slab with a window, hinged on its left edge
  const door = new THREE.Group(), dx = -W / 2 + 0.1, T = 0.95; door.position.set(dx, LIFT - 0.25, zf + 0.06); g.add(door); const ox = W / 2, win = [1.45, 1.45, 7.1, 6.6, 1]; add(door, panel(W, H, win, T, 0.1), black, ox - 0.1, 0, 0);
  add(door, new THREE.ShapeGeometry(rr(new THREE.Shape(), win[0] - W / 2, win[1], win[2], win[3], win[4]), 20), glass("#dfe8ff", 0.1), ox - 0.1, 0, T * 0.45);
  { const lip = new THREE.Shape(); rr(lip, win[0] - W / 2 - 0.02, win[1] - 0.02, win[2] + 0.04, win[3] + 0.04, win[4]); lip.holes.push(rr(new THREE.Path(), win[0] - W / 2 + 0.16, win[1] + 0.16, win[2] - 0.32, win[3] - 0.32, win[4] - 0.14)); add(door, new THREE.ExtrudeGeometry(lip, { depth: 0.3, bevelEnabled: false, curveSegments: 20 }), phys({ color: "#1a201d", roughness: 0.25, metalness: 0.6 }), ox - 0.1, 0, 0.3); }
  const face = print(W, H, 128, (x) => {
    const wm = document.createElement("canvas"); wm.width = 1138; wm.height = Math.round((1138 * word.height) / word.width); const c = wm.getContext("2d"); c.drawImage(word, 0, 0, 1138, wm.height); c.globalCompositeOperation = "source-in"; c.fillStyle = "#58f03a"; c.fillRect(0, 0, 1138, wm.height); // glowing green name
    x.save(); x.shadowColor = "#38ff1e"; x.shadowBlur = 40; x.drawImage(wm, 1.35, 3.05, 7.1, (7.1 * word.height) / word.width); x.shadowBlur = 14; x.drawImage(wm, 1.35, 3.05, 7.1, (7.1 * word.height) / word.width); x.restore();
    x.save(); x.shadowColor = "#ff5a3c"; x.shadowBlur = 26; star(x, 4.9, 1.75, 1.18); x.fillStyle = "#f0e9e2"; x.fill(); x.restore(); star(x, 4.9, 1.75, 1.04); x.fillStyle = "#ef3b25"; x.fill();
    x.fillStyle = "#dfe5df"; x.font = '600 .3px "Barlow Condensed", "JetBrains Mono", sans-serif'; x.textAlign = "center"; x.fillText("EST.", 3.25, 2.68); x.fillText("1873", 6.55, 2.68); x.lineWidth = 0.02; x.strokeStyle = "#58f03a"; x.beginPath(); x.arc(8.6, 3.1, 0.15, 0, 7); x.stroke(); x.fillStyle = "#58f03a"; x.font = "700 .2px sans-serif"; x.fillText("R", 8.6, 3.17);
    x.fillStyle = "#f2f4f0"; x.font = '700 .36px "JetBrains Mono", monospace'; x.fillText("TH3 G4M1NG FR1DG3", 4.9, 12.85);
  }); add(door, new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: face, transparent: true, depthWrite: false, toneMapped: false }), ox - 0.1, H / 2, T + 0.012);
  box(door, 0.35, H - 0.8, 0.3, gasket, 0.3, H / 2, -0.05); box(door, 0.35, H - 0.8, 0.3, gasket, W - 0.5, H / 2, -0.05);

  // bottles
  const make = await bottle({ envMap, word }), rnd = random(3), tall = 6.3, put = (x, z) => { const b = make(); b.scale.setScalar(tall); b.position.set(x, shelfY, z); b.rotation.y = (rnd() - 0.5) * 0.5; g.add(b); return b; };
  const hero = put(0.05, zf - 1.05); put(-2.3, zf - 1.15); put(2.35, zf - 1.15); put(-1.15, zf - 2.75); put(1.2, zf - 2.75); const from = hero.position.clone(), r0 = hero.rotation.y, keep = hero; g.remove(hero); const f = frame(scene, g, { frontYaw: -32 }); g.add(keep);
  // the way out: from the shelf, through the door, up to the camera
  const mist = Array.from({ length: 10 }, () => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: "#e6dcff", transparent: true, opacity: 0, depthWrite: false })); p.userData = { o: rnd(), x: (rnd() - 0.5) * 7, s: 0.8 + rnd() }; g.add(p); return p; });
  return { scene, elevation: 8 * deg, distance: DISTANCE, still: { size: 1.2228, x: 0.017, y: -0.047 },
    pose(s, cam) {
      const h = s.h, t = s.time, open = part(h, 0, 0.62), out = part(h, 0.4, 1) * (1 - 0.72 * (s.g = lerp(s.g || 0, s.held ? 1 : 0, 0.07))), up = part(h, 0.34, 0.75); f.set(s, 0.1 * s.sx * h); door.rotation.y = -1.92 * open;
      hero.position.set(from.x + lerp(0, 1.6, out), from.y + 1.5 * up + 0.16 * Math.sin(t * 1.5) * out, from.z + 13.5 * out); hero.rotation.set(0.12 * out, r0 + (Math.PI * 2 + 0.56 - r0 + 0.25 * s.sx + 0.12 * Math.sin(t * 0.8)) * out, -0.16 * out); hero.scale.setScalar(tall * lerp(1, 1.3, out));
      fans.forEach((b) => (b.rotation.x = t * 5)); lamps.forEach(([l, i]) => (l.intensity = i * (1 + 0.25 * open)));
      mist.forEach((p) => { const u = p.userData, a = (t * 0.25 + u.o) % 1; p.position.set(u.x, shelfY + 0.9 - 2.6 * a * a, zf + 0.4 + 4 * a); p.scale.setScalar((2.4 + 4 * a) * u.s); p.material.opacity = 0.16 * open * Math.sin(Math.PI * a); });
      cam.wide = lerp(1, 1.16, h); cam.look.x -= 0.1 * h; cam.pos.x -= 0.1 * h;
    } };
}
