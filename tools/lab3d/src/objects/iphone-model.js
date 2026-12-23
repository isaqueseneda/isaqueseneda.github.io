// A front-facing modern Pro-style iPhone for the v4 film (no logos).
// Built in millimetres from the real proportions, then scaled so the body is exactly 3.09 world units tall
// (the v3 phone height, so v3's phone keyframes still roughly fit).
//
//   body 71.5 x 147.6 x 8.25 mm, flat titanium band with contoured front and back edges
//   display 393 x 852 pt (65.2 x 141.35 mm), continuous corner radius 55 pt, even black border ~1.95 mm
//   Dynamic Island 126 x 37 pt, 11 pt below the top of the display
//   left side: Action button, volume up, volume down; right side: side button
//
// createPhone({ THREE, RoundedBoxGeometry, envTex, finish, screenW, screenH }) ->
//   { group, screenCanvas, screenCtx, screenTexture, screenMesh, dims, setScreenBrightness }
import { contShape, contPlane } from './outline.js';

export const PHONE_MM = {
  W: 71.5, H: 147.6, D: 8.25,
  rim: 0.9,                // titanium visible around the glass, seen from the front
  border: 2.25,            // black border between the glass edge and the lit display
  screenPt: [393, 852],
  screenRadiusPt: 55,
  island: { w: 126, h: 37, top: 11 },   // points
};
export const PHONE_HEIGHT_WORLD = 3.09;

const FINISHES = {
  natural: { band: '#a9a49c', button: '#9d988f' },
  black:   { band: '#3d3d40', button: '#38383b' },
  white:   { band: '#d9d6d0', button: '#cfccc6' },
  desert:  { band: '#c2a88d', button: '#b59c82' },
};

export function createPhone({ THREE, RoundedBoxGeometry, envTex = null, finish = 'natural', screenW = 1179, screenH = 2556 } = {}) {
  const M = PHONE_MM;
  const k = PHONE_HEIGHT_WORLD / M.H;                       // world units per mm
  const ptMM = (M.W - 2 * (M.rim + M.border)) / M.screenPt[0]; // mm per point (0.1659)
  const scrW = M.screenPt[0] * ptMM, scrH = M.screenPt[1] * ptMM;
  const scrR = M.screenRadiusPt * ptMM;                        // 9.12 mm
  const inset = (M.W - scrW) / 2;                              // band rim + black border (3.15 mm)
  const bodyR = scrR + inset;                                  // concentric outer radius (12.27 mm)
  const glassInset = M.rim;
  const glassR = bodyR - glassInset;
  const fin = FINISHES[finish] || FINISHES.natural;

  const group = new THREE.Group();          // the caller moves, turns and scales this
  const model = new THREE.Group();          // built in mm
  model.scale.setScalar(k);
  group.add(model);

  // ---------- materials ----------
  const envOpt = envTex ? { envMap: envTex } : {};
  const brushed = makeBrushedMaps(THREE);
  const bandMat = new THREE.MeshPhysicalMaterial({
    color: fin.band, metalness: 1, roughness: 0.3, roughnessMap: brushed,
    anisotropy: 0.55, anisotropyRotation: 0, clearcoat: 0.15, clearcoatRoughness: 0.4,
    envMapIntensity: 1.0, ...envOpt,
  });
  const buttonMat = new THREE.MeshPhysicalMaterial({ color: fin.button, metalness: 1, roughness: 0.3, envMapIntensity: 1.0, ...envOpt });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#000000', metalness: 0, roughness: 0.22, clearcoat: 0, envMapIntensity: 0.2, ...envOpt });
  const backMat = new THREE.MeshPhysicalMaterial({ color: '#8f8a83', metalness: 0, roughness: 0.55, envMapIntensity: 0.6, ...envOpt });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.6, metalness: 0.2 });
  const antennaMat = new THREE.MeshStandardMaterial({ color: '#6f6b65', roughness: 0.7, metalness: 0 });

  // ---------- band (body) ----------
  const bevel = 1.05;  // contoured edge where the band meets the glass
  const bandDepth = M.D - 2 * bevel;
  const bandShape = contShape(THREE, M.W - 2 * bevel, M.H - 2 * bevel, Math.max(1, bodyR - bevel), 0.6, 48);
  const bandGeo = new THREE.ExtrudeGeometry(bandShape, { depth: bandDepth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 1 });
  bandGeo.translate(0, 0, -bandDepth / 2);
  // side walls get UVs in mm along the outline, so the brushed map and anisotropy run along the band
  const bandMesh = new THREE.Mesh(bandGeo, [backMat, bandMat]);
  model.add(bandMesh);

  // ---------- front glass (black) ----------
  // a thin slab with a softened edge; its back sits just inside the band lid, its face 0.55 mm proud of it
  const gBevel = 0.2, gDepth = 0.3;
  const zFront = M.D / 2;                       // front face of the band lid
  const glassShape = contShape(THREE, M.W - 2 * glassInset - 2 * gBevel, M.H - 2 * glassInset - 2 * gBevel, glassR - gBevel, 0.6, 48);
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: gDepth, bevelEnabled: true, bevelThickness: gBevel, bevelSize: gBevel, bevelSegments: 3, curveSegments: 1 });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.z = zFront + 0.05;             // spans zFront - 0.15 .. zFront + 0.55
  model.add(glass);
  const zGlass = zFront + 0.05 + gDepth + gBevel;

  // ---------- display ----------
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = screenW; screenCanvas.height = screenH;
  const screenCtx = screenCanvas.getContext('2d');
  const screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;
  screenTexture.anisotropy = 16;
  screenTexture.generateMipmaps = true;
  screenTexture.minFilter = THREE.LinearMipmapLinearFilter;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false, color: 0xffffff });
  const screenMesh = new THREE.Mesh(contPlane(THREE, scrW, scrH, scrR, 0.6, 48), screenMat);
  screenMesh.position.z = zGlass + 0.02;
  model.add(screenMesh);

  // Dynamic Island: a black pill above the display (the app screens leave it out)
  const isl = M.island;
  const islandMesh = new THREE.Mesh(contPlane(THREE, isl.w * ptMM, isl.h * ptMM, (isl.h / 2) * ptMM, 0, 24), new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }));
  islandMesh.position.set(0, scrH / 2 - (isl.top + isl.h / 2) * ptMM, zGlass + 0.04);
  model.add(islandMesh);

  // reflection-only cover glass: black base + additive blending = only the environment reflection is added
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: '#000000', metalness: 0, roughness: 0.06, clearcoat: 0, envMapIntensity: 0.22,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...envOpt,
  });
  const coat = new THREE.Mesh(contPlane(THREE, M.W - 2 * glassInset - 0.2, M.H - 2 * glassInset - 0.2, glassR - 0.1, 0.6, 48), coatMat);
  coat.position.z = zGlass + 0.07;
  coat.renderOrder = 2;
  model.add(coat);

  // ---------- buttons ----------
  // positions in mm from the top of the body (centre of each button); [side, centreFromTop, length]
  const BTN = [
    ['L', 30.0, 7.6],    // Action button
    ['L', 45.5, 11.4],   // volume up
    ['L', 60.0, 11.4],   // volume down
    ['R', 53.5, 18.5],   // side button
  ];
  const btnProud = 0.55, btnThick = 2.6;
  for (const [side, fromTop, len] of BTN) {
    const g = new RoundedBoxGeometry(btnProud * 2 + 0.6, len, btnThick, 4, btnThick / 2 - 0.05);
    const b = new THREE.Mesh(g, buttonMat);
    const sx = side === 'L' ? -1 : 1;
    b.position.set(sx * (M.W / 2 - 0.3), M.H / 2 - fromTop, 0);
    model.add(b);
  }

  // antenna breaks: thin non-metal strips across the band (top/bottom on each side)
  const ant = (x, y, w, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, bandDepth + 0.4), antennaMat); m.position.set(x, y, 0); model.add(m); };
  for (const sx of [-1, 1]) {
    ant(sx * (M.W / 2 - 0.02), M.H / 2 - 17, 0.12, 0.7);
    ant(sx * (M.W / 2 - 0.02), -M.H / 2 + 17, 0.12, 0.7);
  }
  ant(-M.W / 2 + 19, M.H / 2 - 0.02, 0.7, 0.12);
  ant(M.W / 2 - 19, -M.H / 2 + 0.02, 0.7, 0.12);

  // bottom: USB-C port and speaker / microphone holes
  const port = new THREE.Mesh(new RoundedBoxGeometry(8.6, 0.4, 2.7, 3, 0.18), darkMat);
  port.position.set(0, -M.H / 2 + 0.12, 0); model.add(port);
  const holeGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(holeGeo, darkMat);
    h.position.set(sx * (8.6 + i * 1.55), -M.H / 2 + 0.08, 0); model.add(h);
  }

  const dims = {
    W: M.W * k, H: M.H * k, D: M.D * k,
    mmToWorld: k, ptToWorld: ptMM * k,
    screenW: scrW * k, screenH: scrH * k, screenRadius: scrR * k,
    screenZ: (zGlass + 0.02) * k,   // front of the display, in the group's local space
    frontZ: (zGlass + 0.07) * k,    // outermost front surface (cover glass)
    canvas: [screenW, screenH],
    pt: M.screenPt,
  };

  function setScreenBrightness(b) { screenMat.color.setScalar(b); }

  return { group, model, screenCanvas, screenCtx, screenTexture, screenMesh, dims, setScreenBrightness, materials: { bandMat, glassMat, coatMat, screenMat } };
}

// a fine streaked roughness map: brushed metal along the band (u runs along the outline, in mm)
function makeBrushedMaps(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, c.width, c.height);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const y = rnd() * c.height, len = 40 + rnd() * 300, x0 = rnd() * c.width;
    const v = 100 + Math.round(rnd() * 70);
    x.strokeStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.35})`;
    x.lineWidth = 0.6 + rnd() * 0.8;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + len, y); x.stroke();
    x.beginPath(); x.moveTo(x0 - c.width, y); x.lineTo(x0 - c.width + len, y); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 40, 1 / 6);   // UVs are in mm: one tile per 40 mm along the band, 6 mm across
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
