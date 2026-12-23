import * as THREE from "three";

/* Seen-through layers (ribs, inner walls): drawn with the solid parts, so the plastic in front refracts and blurs them. */
export function ghost({ color = "#f6f4ec", base = 0.1, rim = 0.5, power = 2, side = THREE.DoubleSide } = {}) {
  return new THREE.ShaderMaterial({
    side, depthWrite: false, transparent: false, blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: new THREE.Vector3(base, rim, power) } },
    vertexShader: `varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); v = -p.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 c; uniform vec3 k; varying vec3 n; varying vec3 v;
      void main(){ vec3 N = normalize(n); float f = 1. - abs(dot(N, normalize(v)));
        float l = .80 + .20 * dot(faceforward(N, -normalize(v), N), normalize(vec3(-.3,.8,.5)));
        gl_FragColor = vec4(c * l, clamp(k.x + k.y * pow(f, k.z), 0., 1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/* Holographic foil: the colour bands move with the viewing angle, the print sits on top. ink.r = white print, ink.g = dark dots. */
export function foil(ink, { tint = 0, bands = 2.6 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ink: { value: ink }, tint: { value: tint }, bands: { value: bands } },
    vertexShader: `varying vec2 u; varying vec3 e; varying vec3 n; varying vec3 v;
      void main(){ u = uv; vec4 p = modelViewMatrix * vec4(position,1.); v = -p.xyz; n = normalMatrix * normal;
        e = normalize((inverse(modelViewMatrix) * vec4(0.,0.,0.,1.)).xyz - position); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D ink; uniform float tint, bands; varying vec2 u; varying vec3 e; varying vec3 n; varying vec3 v;
      void main(){
        vec2 q = u; float bow = .16 * sin(q.x * 2.6 + .5) + .05 * sin(q.x * 7. + q.y * 3.);
        float p = (q.y + bow) * bands + e.y * 2.4 + e.x * 1.5;
        vec3 w = .5 + .5 * cos(6.28318 * (vec3(p) + vec3(0., .36, .68)));
        vec3 pastel = vec3(.84,.76,.83) + (w - .5) * vec3(.14,.15,.12);          // battery: pink, mint, yellow, lilac
        vec3 vivid = vec3(.70,.57,.73) + (w - .5) * vec3(.26,.28,.16); // sticker: stronger violet and teal
        vec3 c = mix(pastel, vivid, tint);
        float s = pow(max(0., 1. - abs(fract(p * .5) - .5) * 2.), 6.); c += .12 * s;
        float f = abs(dot(normalize(n), normalize(v))); c *= .72 + .28 * f;
        c = pow(c, vec3(2.2));
        vec3 t = texture2D(ink, u).rgb; c = mix(c, c * vec3(.24,.14,.22), t.g * (1. - tint) * .8); c = mix(c, vec3(.93,.92,.92), t.r * mix(.72, .92, tint));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/* Soft studio: a bright overhead panel, tall side panels, a dark floor strip for contrast. */
export function studio(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry();
  const add = (x, y, z, sx, sy, sz, v, side = THREE.FrontSide) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v * 0.985), side })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); s.add(m); };
  add(0, 0, 0, 20, 20, 20, 0.36, THREE.BackSide);
  add(0, 9.4, 1, 11, 0.4, 7, 5.0);
  add(-9.4, 1.5, 3, 0.4, 11, 4, 3.6);
  add(9.4, 2, 2, 0.4, 10, 4, 2.2);
  add(-3.5, 4.5, 9.4, 5, 4, 0.4, 2.6);
  add(0, 3, -9.4, 12, 6, 0.4, 2.2);
  add(0, -9.4, 0, 18, 0.4, 18, 0.16);
  add(5.5, -2, 9.2, 5, 9, 0.4, 0.1);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.035).texture; g.dispose();
  return t;
}
