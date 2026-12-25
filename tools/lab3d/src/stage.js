// One WebGL renderer for the whole page. It draws each object off screen and copies the picture into that card's own canvas,
// so a page with a dozen objects still uses a single graphics context (phones allow only a few).
import * as THREE from "three";
import { environments, loaders } from "./kit.js";
let photo = null; export const usePhoto = async () => { photo ||= await import("./photo.js"); photo.keepStudios(); }; // render.js only

const OBJECTS = {
  boringphone: () => import("./objects/quicksnake.js"), macbook: () => import("./objects/macbook.js"), mysig: () => import("./objects/iphone.js").then((m) => m.mysig), myhangs: () => import("./objects/iphone.js").then((m) => m.myhangs),
  ourice: () => import("./objects/ourice.js"), barstamp: () => import("./objects/barcv.js").then((m) => m.stamp), barbadge: () => import("./objects/barcv.js").then((m) => m.badge), fridge: () => import("./objects/fridge.js"), feedpeek: () => import("./objects/ipad.js"),
  winepopper: () => import("./objects/winepopper.js"), fitting: () => import("./objects/fitting.js"), vibe: () => import("./objects/vibe.js"), shieldfont: () => import("./objects/shieldfont.js"), guapore: () => import("./objects/guapore.js"), pringheels: () => import("./objects/pringheels.js"),
};
// The pictures and models each object asks for, fetched ahead into the browser's cache. A name missing here only means that file loads at the click.
const lab = (...l) => l.map((f) => "lab/" + f), FILES = {
  boringphone: [...["cover-screen", "main-screen", "keys", "print-inside", "sticker", "battery", "side-left", "side-right", "pcb-lid", "pcb-base", "flex-bottom"].map((f) => f + ".webp"), ...["title", "won", "head", "tail", "party", "000", "999"].map((f) => `snake-${f}.png`)].map((f) => "boring-phone/" + f),
  macbook: lab("macbook.glb", "megatable-screen.webp", "megatable-class.webp", "megatable-class-dark.webp", "megatable-screen-dark.webp", "megatable-lesson.webp"), mysig: lab("mysig-screen.webp"), myhangs: lab("myhangs-screen.webp"), ourice: lab("ice-this.webp", "ice-our.webp", "ice-ice.webp", "ice-views.webp", "ice-height.webp"),
  barstamp: lab("barxp-words.png"), barbadge: lab("barxp-words.png"), fridge: lab("heineken-word.webp"), feedpeek: lab("ipad.glb", "feedpeek-screen.webp"), winepopper: lab("wp-mark.webp"), fitting: lab("fitting.glb"), shieldfont: lab("shieldfont-back.webp", "shieldfont-ink.webp"),
};
export async function files(name, base) {
  const list = FILES[name] || []; await OBJECTS[name](); if (list.some((f) => f.endsWith(".glb"))) await loaders();
  await Promise.all(list.map((f) => fetch(`${base}images/3d/${f}`).then((r) => r.blob())));
}
const FOV = 24, HALF = Math.tan((FOV * Math.PI) / 360), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const mix = THREE.MathUtils.lerp, tmpQ = new THREE.Quaternion(), ONE = new THREE.Quaternion();

export function createStage(base, best = false) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.transmissionResolutionScale = best ? 1 : 0.7;
  const snap = best && photo ? photo.photographer(renderer) : null, env = environments(renderer), loads = new Map(), objects = new Map(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60); let W = 0, H = 0;
  renderer.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault());

  const pageColour = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== "transparent" && !/^rgba\(.*, 0\)$/.test(b)) return b; n = n.parentElement; } return "#fff"; };

  function aim(o, x) {
    const v = x.view, s = x.s, m = o.still, side = v.sh * m.size; // side: how many css pixels the object's square frame takes
    const cam = { pos: new THREE.Vector3(0, Math.sin(o.elevation), Math.cos(o.elevation)).multiplyScalar(o.distance), look: new THREE.Vector3(), wide: 1, centre: 0, side, share: v.sh / v.h, view: v, aspect: v.fit || v.w / v.h, half: (HALF * v.h) / side };
    o.pose(s, cam);
    camera.fov = (2 * Math.atan(cam.half * cam.wide) * 180) / Math.PI; camera.aspect = v.w / v.h; camera.near = Math.max(0.01, cam.pos.distanceTo(cam.look) - 3); camera.far = 40;
    camera.position.copy(cam.pos); camera.up.set(0, 1, 0); camera.lookAt(cam.look); if (cam.roll) camera.rotateZ(cam.roll);
    const cx = mix(v.cx + m.x * v.sh, v.w / 2, cam.centre), cy = mix(v.cy + m.y * v.sh, v.h / 2, cam.centre);
    const [ox, oy] = cam.shift || [0, 0]; camera.setViewOffset(v.w, v.h, v.w / 2 - cx - ox * v.h, v.h / 2 - cy - oy * v.h, v.w, v.h); camera.updateProjectionMatrix();
  }
  function render(o, x, w, h) {
    if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); renderer.setSize(W, H, false); }
    o.scene.background = o.paper ? new THREE.Color(pageColour(x.el)) : null;
    renderer.toneMappingExposure = o.exposure ?? 1; renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); renderer.clear(); if (snap && o.photo && !x.quick) snap(o, camera, w, h); else renderer.render(o.scene, camera);
  }
  return {
    renderer, THREE, objects, camera,
    load(name) {
      if (!loads.has(name)) loads.set(name, OBJECTS[name]().then((m) => m.build({ THREE, renderer, env, base })).then((o) => { o.still = { size: 1, x: 0, y: 0, ...o.still }; objects.set(name, o); return o; }));
      return loads.get(name);
    },
    async ready(x) { const o = objects.get(x.name); aim(o, x); if (renderer.compileAsync) await renderer.compileAsync(o.scene, camera).catch(() => {}); }, // shaders compile in the background
    alive: (name) => objects.get(name).alive !== false,
    draw(x) { const o = objects.get(x.name), c = x.canvas; aim(o, x); render(o, x, c.width, c.height); x.ctx.clearRect(0, 0, c.width, c.height); x.ctx.drawImage(renderer.domElement, 0, H - c.height, c.width, c.height, 0, 0, c.width, c.height); },
    turn(s, dx, dy) { s.q ||= new THREE.Quaternion(); s.q.premultiply(tmpQ.setFromAxisAngle(Y, dx)).premultiply(tmpQ.setFromAxisAngle(X, dy)).normalize(); },
    goHome(s, dt) { // turn back to the composed position, the short way round
      const e = 1 - Math.exp(-5.5 * dt); let m = false;
      if (s.yaw) { s.yaw = Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)); s.yaw *= 1 - e; if (Math.abs(s.yaw) < 0.002) s.yaw = 0; m = true; }
      if (s.q) { s.q.slerp(ONE, e); if (s.q.angleTo(ONE) < 0.003) s.q = null; m = true; }
      return m;
    },
  };
}
