// The Boring Phone. Rests half open, as on the campaign picture (pose solved from images/phone.png); hover opens it.
import * as THREE from "three";
import { buildPhone, OPEN, AXIS } from "../../../boring-phone/src/phone.js";
import { studio } from "../../../boring-phone/src/materials.js";
import { DISTANCE, deg, lerp, loadImage, texture } from "../kit.js";
const FILES = { cover: "cover-screen", main: "main-screen", keys: "keys", print: "print-inside", sticker: "sticker", battery: "battery", sideLeft: "side-left", sideRight: "side-right", pcbLid: "pcb-lid", pcbBase: "pcb-base", flex: "flex-bottom" };
const COLOUR = new Set(["cover", "main", "pcbLid", "pcbBase", "flex"]);

export async function build({ env, base }) {
  const tex = {}, n = 256, d = new Uint8Array(n * n * 4); let r = 7;
  for (let i = 0; i < n * n; i++) { r = (r * 16807) % 2147483647; const v = 150 + (r % 105); d.set([v, v, v, 255], i * 4); }
  const g = (tex.grain = new THREE.DataTexture(d, n, n)); g.wrapS = g.wrapT = THREE.RepeatWrapping; g.repeat.set(0.7, 0.7); g.generateMipmaps = true; g.minFilter = THREE.LinearMipmapLinearFilter; g.magFilter = THREE.LinearFilter; g.needsUpdate = true;
  await Promise.all(Object.entries(FILES).map(async ([k, f]) => { tex[k] = texture(await loadImage(`${base}images/3d/boring-phone/${f}.webp`), { srgb: COLOUR.has(k) }); }));
  const scene = new THREE.Scene(); scene.environment = env.custom("phone", studio); scene.environmentIntensity = 0.8;
  const U = 1 / 60.6, sun = new THREE.DirectionalLight("#fff8ee", 1.7); sun.position.set(-1.8, 3.2, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 1, far: 9 }); scene.add(sun);
  const phone = buildPhone(tex), centre = new THREE.Group(), pose = new THREE.Group(), turn = new THREE.Group(); centre.add(phone); pose.add(centre); turn.add(pose); turn.scale.setScalar(U); scene.add(turn);
  const at = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * deg, y * deg, z * deg)), rest = at(-32, 28.6, 35.3), wide = at(-9, -17, 5), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), REST = 25.4 * deg;
  return {
    scene, exposure: globalThis.PHOTO ? 1.22 : 1, photo: { lens: 0.0015, toe: 0.5 }, elevation: 0, distance: DISTANCE, paper: true, alive: false, loop: 0, still: { size: 1.0302, x: -0.063, y: -0.0478 },
    pose(s, cam) {
      const h = s.h, open = lerp(REST, OPEN, h); phone.userData.hinge.rotation.x = -open;
      pose.quaternion.slerpQuaternions(rest, wide, h); centre.position.set(0, lerp(-3.5, -46, h), lerp(-2, 10, h));
      turn.quaternion.copy(q.setFromAxisAngle(Y, s.yaw + s.sx * 0.16 * h)); if (s.q) turn.quaternion.premultiply(s.q);
      cam.centre = h; const whole = (2 * 116 * U) / (2 * cam.half * DISTANCE); // the open phone against the height of the picture
      if (s.free) cam.wide = lerp(1, Math.max(1, whole / 0.84), h); // 3D mode: step back until all of it fits
      else { const card = s.kind === "card"; cam.wide = lerp(1, whole * (card ? 0.8 : 0.78), h); const y = (card ? 58 : 46) * U * h, x = -0.1 * h; cam.look.x += x; cam.pos.x += x; cam.look.y += y; cam.pos.y += y; } // close on the screen: the top stays in view, the number keys run out at the bottom
    },
  };
}
