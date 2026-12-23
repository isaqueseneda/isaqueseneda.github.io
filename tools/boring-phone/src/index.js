import * as THREE from "three";
import { buildPhone, OPEN } from "./phone.js";
import { studio } from "./materials.js";
import { grab } from "./grab.js";

const FILES = { cover: "cover-screen", main: "main-screen", keys: "keys", print: "print-inside", sticker: "sticker", battery: "battery", sideLeft: "side-left", sideRight: "side-right", pcbLid: "pcb-lid", pcbBase: "pcb-base", flex: "flex-bottom" };
const COLOUR = new Set(["cover", "main", "pcbLid", "pcbBase", "flex"]);

function grain() { // fine moulded texture of the matte plastic
  const n = 256, d = new Uint8Array(n * n * 4); let s = 7;
  for (let i = 0; i < n * n; i++) { s = (s * 16807) % 2147483647; const v = 150 + (s % 105); d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.7, 0.7); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/* Puts the phone in `el`. Drag turns it any way round, a tap opens and closes it.
   options: assets (folder of the textures), pose [x, y, z] in degrees, open 0..1, fill (share of the box height), idle (slow turn until touched) */
export async function mountBoringPhone(el, { assets = "images/3d/boring-phone/", pose = [-14, -26, 6], open = 0, fill = 0.8, idle = true, background = null, tapOpens = true, pixelRatio = Math.min(devicePixelRatio || 1, 2) } = {}) {
  const loader = new THREE.TextureLoader(), tex = { grain: grain() };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  await Promise.all(Object.entries(FILES).map(async ([k, f]) => {
    const t = await loader.loadAsync((typeof assets === "function" ? assets(f) : assets + f + ".webp"));
    t.colorSpace = COLOUR.has(k) ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; tex[k] = t;
  }));
  renderer.setPixelRatio(pixelRatio); // the plastic refracts what is behind it, so the scene has to know the colour of the page
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const cv = renderer.domElement; cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab"; el.appendChild(cv);

  const scene = new THREE.Scene(); scene.environment = studio(renderer); scene.environmentIntensity = 0.8;
  const sun = new THREE.DirectionalLight("#fff8ee", 1.7); sun.position.set(-110, 190, 240); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.4;
  Object.assign(sun.shadow.camera, { left: -115, right: 115, top: 115, bottom: -115, near: 80, far: 520 }); scene.add(sun);

  const camera = new THREE.PerspectiveCamera(20, 1, 150, 1400);
  const turn = new THREE.Group(), centre = new THREE.Group(), phone = buildPhone(tex); centre.add(phone); turn.add(centre); scene.add(turn);

  const paper = () => {
    let n = el, c = background; while (!c && n) { const b = getComputedStyle(n).backgroundColor; if (b && !/^(transparent|rgba\(.*, 0\))$/.test(b)) c = b; n = n.parentElement; }
    const col = new THREE.Color(c || "#fff"); if (!scene.background || !scene.background.equals(col)) { scene.background = col; st.dirty = true; }
  };
  const st = { open, target: open, dirty: true, live: true };
  const place = () => {
    const a = -OPEN * st.open; phone.userData.hinge.rotation.x = a;
    centre.position.set(0, -46 * st.open, 0.9 + 9 * st.open);
    const size = 112 + (212 - 112) * Math.min(1, st.open * 1.15), need = size / fill, wide = 60 / (0.86 * camera.aspect);
    camera.position.z = Math.max(need, wide) / 2 / Math.tan((camera.fov * Math.PI) / 360) + 12;
  };
  const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); st.dirty = true; };
  const ctl = grab(cv, turn, { idle, onTap: () => { if (tapOpens) st.target = st.target > 0.5 ? 0 : 1; } });
  const euler = (p) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.map((d) => (d * Math.PI) / 180), "XYZ"));
  turn.quaternion.copy(euler(pose));

  paper(); const theme = new MutationObserver(() => setTimeout(paper, 0)); [document.documentElement, document.body].forEach((n) => theme.observe(n, { attributes: true, attributeFilter: ["class"] }));

  let last = 0, raf = 0;
  const frame = (now) => {
    raf = st.live ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const moved = ctl.step(dt);
    if (Math.abs(st.target - st.open) > 0.0005) { st.open += (st.target - st.open) * (1 - Math.exp(-7 * dt)); st.dirty = true; } else if (st.open !== st.target) { st.open = st.target; st.dirty = true; }
    if (moved || st.dirty) { place(); renderer.render(scene, camera); st.dirty = false; }
  };
  const ro = new ResizeObserver(resize); ro.observe(el); resize();
  const run = (on) => { if (on === st.live && raf) return; st.live = on; if (on && !raf) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver((e) => run(e[0].isIntersecting)); io.observe(el); run(true);

  return {
    repaint: paper, canvas: cv, renderer, scene, camera, phone,
    setOpen(v) { st.target = v; }, get open() { return st.target > 0.5; },
    pose(p, o = st.open) { ctl.halt(); turn.quaternion.copy(euler(p)); st.open = st.target = o; place(); renderer.render(scene, camera); },
    dispose() { st.live = false; cancelAnimationFrame(raf); ro.disconnect(); theme.disconnect(); io.disconnect(); ctl.dispose(); renderer.dispose(); cv.remove(); },
  };
}
