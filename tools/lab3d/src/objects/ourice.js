// "This is our ice" thermos (Rogers): outline measured on images/ice-cover.png (picture pixels, y down).
// Hover: the cap screws off and floats aside, the bottle leans over, and there is crushed rink ice inside, with cold mist.
import * as THREE from "three";
import { BEAT, DISTANCE, deg, frame, frost, grain, lathe, lerp, loadImage, paint, part, puff, random, studioLook, texture } from "../kit.js";
export async function build({ env, base }) {
  const scene = new THREE.Scene(), look = studioLook(scene, env), envMap = scene.environment, Y0 = 1259, g = new THREE.Group(), cap = new THREE.Group(), body = new THREE.Group(); g.add(body, cap);
  const coat = (o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: "#141416", roughness: 0.82, roughnessMap: grain(), normalMap: frost(6), sheen: 0.35, sheenColor: "#3a3d44", sheenRoughness: 0.8, envMap, envMapIntensity: 0.75, ...o }); m.normalScale.set(0.2, 0.2); return m; };
  const matte = coat(), steel = new THREE.MeshPhysicalMaterial({ color: "#e4e4e6", metalness: 1, roughness: 0.1, envMap, envMapIntensity: 1.25 }), brushed = new THREE.MeshPhysicalMaterial({ color: "#dfe5ea", metalness: 0.8, roughness: 0.35, emissive: "#9fb6c6", emissiveIntensity: 0.05, envMap, side: THREE.DoubleSide });
  const add = (to, geo, m) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
  add(cap, lathe([[0, 224], [150, 224], [184, 226], [205, 233], [219, 245], [226, 262], [229, 285], [229, 438], [228.4, 441], [205, 441]], Y0), matte); add(cap, lathe([[0, 220.5], [160, 220.5], [166, 222.5], [167, 225]], Y0), steel);
  add(body, lathe([[228.2, 440.5], [230.2, 443], [231.4, 449], [231.6, 458], [231.2, 467], [230, 472.5], [229.4, 474]], Y0), steel); add(body, lathe([[250, 1150], [249.5, 1166], [246, 1182], [238, 1196], [224, 1210], [200, 1232], [160, 1246], [110, 1254], [0, 1258]], Y0), matte);
  add(body, lathe([[229.4, 473.8], [232.5, 475.5], [234.4, 478], [235.05, 480.5]], Y0), matte);
  const ims = await Promise.all(["this", "our", "ice"].map((w) => loadImage(`${base}images/3d/lab/ice-${w}.webp`))), rT = 235.05, rB = 250, top = 480, bot = 1150, W = 3072, k = W / (Math.PI * (rT + rB)), H = Math.round((bot - top) * k);
  const print = paint(W, H, (x) => { x.fillStyle = "#121213"; x.fillRect(0, 0, W, H); [[777, 983, 584, 647], [689, 1071, 668, 862], [743, 1018, 873, 1061]].forEach(([l, r, t, b], i) => x.drawImage(ims[i], W / 2 + (l - 885) * k, (t - top) * k, (r - l) * k, (b - t) * k)); });
  add(body, new THREE.CylinderGeometry(rT, rB, bot - top, 160, 1, true, -Math.PI, Math.PI * 2), coat({ map: print, color: "#ffffff" })).position.y = Y0 - (top + bot) / 2;
  const f = frame(scene, g);

  // what the cap hides: threaded steel neck, the inside of the flask, ice
  const inside = new THREE.Group(); body.add(inside);
  add(inside, lathe([[202, 356], [207, 357], [209, 361], [209, 372], [213, 376], [213, 384], [209, 388], [209, 398], [213, 402], [213, 410], [209, 414], [209, 441], [228, 441]], Y0), steel);
  add(inside, new THREE.LatheGeometry([[202, 356], [198, 366], [196, 460], [192, 760], [0, 765]].map(([r, y]) => new THREE.Vector2(r, Y0 - y)), 96), brushed);
  // Broken ice, path traced in Blender (tools/lab3d/blender/ice.py) from 8 sides. The heap has its real shape; the two pictures nearest to where
  // we stand are laid over it and blended, so the reflections inside the ice travel as the bottle turns.
  const [views, tall] = await Promise.all(["ice-views", "ice-height"].map((n) => loadImage(`${base}images/3d/lab/${n}.webp`))), relief = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(tall, 0, 0); return x.getImageData(0, 0, 128, 128).data; })();
  const high = (x, z) => { const q = (v) => Math.min(126.99, Math.max(0, (v / 400 + 0.5) * 128 - 0.5)), a = q(x), b = q(z), i = Math.floor(a), j = Math.floor(b), at = (k, l) => relief[(l * 128 + k) * 4]; return ((((at(i, j) * (1 - a + i) + at(i + 1, j) * (a - i)) * (1 - b + j) + (at(i, j + 1) * (1 - a + i) + at(i + 1, j + 1) * (a - i)) * (b - j)) / 255) * 2.4 - 1.6) * 100; };
  const map = texture(views, { srgb: false }), heapGeo = new THREE.RingGeometry(0.5, 197, 220, 90), iceEye = { value: new THREE.Vector3() }; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  { const p = heapGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), r = Math.min(1, 188 / Math.hypot(x, z)); p.setXYZ(i, x, Math.min(high(x * r, z * r), 34 - 46 * part(Math.hypot(x, z), 120, 197)), z); } }
  const heap = add(inside, heapGeo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { map: { value: map }, eye: iceEye }, vertexShader: "varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `precision highp float; varying vec3 p; uniform sampler2D map; uniform vec3 eye; const float E = ${(42.6 * deg).toFixed(5)};
      vec3 view(float k) { k = mod(k, 8.0); float a = -k * 0.7853982; vec2 q = vec2(p.x, -p.z) / 100.0; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; vec2 uv = clamp(vec2(q.x, q.y * sin(E) + p.y / 100.0 * cos(E)) / 4.4 + 0.5, 0.004, 0.996); return texture2D(map, vec2((mod(k, 4.0) + uv.x) / 4.0, (1.0 - floor(k / 4.0) + uv.y) / 2.0)).rgb; }
      void main() { float k = mod((atan(-eye.z, eye.x) + 1.5707963) / 0.7853982 + 16.0, 8.0), n = floor(k); vec3 c = mix(view(n), view(n + 1.0), smoothstep(0.2, 0.8, k - n)); c = clamp((c - 0.07) * 1.42, 0.0, 1.0); gl_FragColor = vec4(c, 1.0); }` })); heap.position.y = Y0 - 356; heap.frustumCulled = false;
  const rnd = random(23);
  // cold mist: spills over the rim and sinks
  const mist = Array.from({ length: 16 }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })); p.userData = { a: (i / 16) * Math.PI * 2 + rnd(), o: rnd(), s: 0.8 + rnd() * 0.6 }; g.add(p); return p; });
  inside.visible = false; const capY = Y0 - 441, at = new THREE.Vector3();

  return { scene, elevation: 14 * deg, distance: DISTANCE, exposure: look.exposure, paper: true, still: { size: 1.1678, x: -0.0002, y: -0.0017 },
    pose(s, cam) {
      const h = s.h, un = part(h, 0, 0.45), up = part(h, 0.08, 0.75), away = part(h, 0.35, 1), t = s.time; f.set(s, 0.1 * s.sx * h); inside.visible = h > 0.01;
      f.tilt.rotation.set(0.5 * away + 0.04 * s.sy * h, 0, 0.1 * away);
      cap.rotation.set(-0.42 * away, un * 5, -0.5 * away, "ZXY"); // screws off, then hangs in the air beside the bottle
      const bob = Math.sin(t * BEAT) * 8 * away; at.set(0, capY, 0).applyEuler(cap.rotation); cap.position.set(150 * away - at.x, capY + 46 * un + 235 * up + bob - at.y, -170 * away - at.z);
      mist.forEach((p) => { const u = p.userData, life = (t * 0.25 + u.o) % 1, r = 150 + 170 * life; p.position.set(Math.cos(u.a) * r, Y0 - 372 + 46 * Math.sin(life * 2.2) - 210 * life * life, Math.sin(u.a) * r); p.scale.setScalar((150 + 190 * life) * u.s); p.material.opacity = 0.34 * away * Math.sin(Math.PI * Math.min(1, life * 1.05)); });
      cam.wide = lerp(1, 1.3, away); cam.look.y += 0.22 * away; cam.pos.y += 0.22 * away; f.holder.updateMatrixWorld(true); heap.updateWorldMatrix(true, false); heap.worldToLocal(iceEye.value.copy(cam.pos));
      if (!s.free) { const size = { card: 0.8, hero: 0.92, mini: 0.95 }[s.kind] / cam.share; cam.wide = lerp(1, 1.3 / size, away); cam.centre = away; cam.shift = [-0.02 * away, { card: 0.105, hero: 0.03, mini: 0.03 }[s.kind] * away]; } // hover: it takes its hat off, low in the card, under the title
    } };
}
