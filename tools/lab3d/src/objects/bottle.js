// A 330 ml Heineken bottle, 1 unit tall, rebuilt from the Gaming Fridge film (0:12 and 0:28). The glass is traced, not faked: for every
// pixel a ray bends into the green wall, through the beer (or the air in the neck), through the far wall and out again, losing colour on
// the way, and then sees the lights around it. Label, neck print and water drops are part of the same surface.
import * as THREE from "three";
import { paint } from "../kit.js";
const cm = 1 / 23, FILL = 18.6;
export async function bottle({ envMap, word, studio }) {
  const outer = [[2.58, 0], [2.8, 0.1], [2.95, 0.3], [3.01, 0.65], [3.02, 1.2], [3.02, 6], [3.02, 12.1], [2.98, 12.7], [2.84, 13.2], [2.56, 13.75], [2.27, 14.2], [2.08, 14.75], [1.96, 15.4], [1.82, 16.6], [1.68, 17.9], [1.58, FILL], [1.49, 19.8], [1.42, 21], [1.38, 21.5], [1.46, 21.62], [1.49, 21.85], [1.45, 22.1], [1.34, 22.2], [1.3, 22.7]]; // measured on the film, 0:12
  const curve = new THREE.SplineCurve(outer.map(([r, y]) => new THREE.Vector2(r, y))), pts = curve.getPoints(400), N = 1024, prof = new Float32Array(N * 4), last = 23;
  { let k = 0; for (let i = 0; i < N; i++) { const y = (i / (N - 1)) * last; while (k < pts.length - 2 && pts[k + 1].y < y) k++; const a = pts[k], b = pts[k + 1], r = a.x + (b.x - a.x) * Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1))); prof.set([r, r - 0.28, 0, 1], i * 4); } }
  const profile = new THREE.DataTexture(prof, N, 1, THREE.RGBAFormat, THREE.FloatType); profile.minFilter = profile.magFilter = THREE.NearestFilter; profile.needsUpdate = true;
  const phys = (o) => new THREE.MeshPhysicalMaterial({ envMap, ...o });
  const star = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.4 : r, a = (i * Math.PI) / 5; x[i ? "lineTo" : "moveTo"](cx + q * Math.sin(a), cy - q * Math.cos(a)); } x.closePath(); };
  // label, in tenths of a millimetre: 78 mm round the glass, 86 mm high
  const LW = 780, LH = 860, S = 1.7, INK = "#dfe8dc", label = paint(LW * S, LH * S, (x) => {
    x.scale(S, S); const cx = LW / 2, cy = 420, pill = (w, h) => { x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, w / 2); };
    const along = (txt, w, h, size, top, gap) => { // letters round the end of a pill
      x.font = `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; const R = w / 2, my = top ? cy - h / 2 + R : cy + h / 2 - R, ws = [...txt].map((c) => x.measureText(c).width + gap), all = ws.reduce((a, b) => a + b, 0); let s = -all / 2; [...txt].forEach((c, i) => { const a = (s + ws[i] / 2) / R; s += ws[i]; x.save(); x.translate(cx + R * Math.sin(a), my + (top ? -1 : 1) * R * Math.cos(a)); x.rotate(top ? a : -a); x.fillText(c, 0, 0); x.restore(); }); };
    pill(690, 810); x.fillStyle = "rgba(4,38,17,.78)"; x.fill(); x.lineWidth = 7; x.strokeStyle = INK; pill(664, 784); x.stroke(); x.lineWidth = 2.5; pill(640, 760); x.stroke(); // dark green frame, silver lines
    x.fillStyle = INK; along("HEINEKEN ORIGINAL", 530, 650, 68, true, 6); along("PURE MALT LAGER", 530, 650, 68, false, 8);
    const g = x.createLinearGradient(0, cy - 260, 0, cy + 260); g.addColorStop(0, "#e6ede2"); g.addColorStop(1, "#c3cfc0"); pill(404, 524); x.fillStyle = g; x.fill(); x.lineWidth = 4; x.strokeStyle = "rgba(5,60,26,.9)"; pill(376, 496); x.stroke(); x.lineWidth = 2; pill(356, 476); x.stroke();
    x.save(); pill(346, 466); x.clip(); x.strokeStyle = "rgba(10,80,36,.28)"; x.lineWidth = 2; for (let i = 0; i < 60; i++) { x.beginPath(); x.moveTo(cx - 180, cy - 240 + i * 8); x.lineTo(cx + 180, cy - 240 + i * 8); x.stroke(); } x.restore();
    star(x, cx, cy - 138, 82); x.fillStyle = "#e3231b"; x.fill(); x.fillStyle = "rgba(6,58,26,.92)"; x.font = '700 24px "Barlow Condensed", "Arial Narrow", sans-serif'; ["PREMIUM QUALITY", "BREWED WITH", "NATURAL INGREDIENTS"].forEach((s, i) => x.fillText(s, cx, cy + 124 + i * 30));
    x.fillStyle = INK; x.fillRect(16, cy - 82, LW - 32, 164); x.fillStyle = "#06270f"; x.fillRect(16, cy - 73, LW - 32, 146); const w = 690; x.drawImage(word, cx - w / 2, cy - (w * word.height) / word.width / 2 + 3, w, (w * word.height) / word.width);
    x.fillStyle = INK; x.font = '600 34px "Barlow Condensed", "Arial Narrow", sans-serif'; x.fillText("330ml", cx, 846);
  });
  const neck = paint(256, 1024, (x) => { star(x, 128, 92, 74); x.fillStyle = "#e3231b"; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.translate(128, 590); x.rotate(-Math.PI / 2); const w = 800; x.drawImage(word, -w / 2, -(w * word.height) / word.width / 2, w, (w * word.height) / word.width); });
  const crown = new THREE.CylinderGeometry(1.42 * cm, 1.62 * cm, 0.62 * cm, 126, 1), p = crown.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.045 * Math.cos(a * 21); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } crown.computeVertexNormals();
  const top = paint(256, 256, (x) => { x.fillStyle = "#0f6a35"; x.fillRect(0, 0, 256, 256); star(x, 128, 132, 80); x.fillStyle = "#e3231b"; x.fill(); x.lineWidth = 8; x.strokeStyle = "#eef2ec"; x.stroke(); });
  const topM = phys({ map: top, metalness: 0.4, roughness: 0.35 }), cap = phys({ color: "#0c4a2a", metalness: 0.75, roughness: 0.3, envMapIntensity: 1.3 });
  const body = new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...pts.map((p) => new THREE.Vector2(p.x * cm, Math.max(0, p.y) * cm))], 128); label.anisotropy = neck.anisotropy = 16; label.wrapS = neck.wrapS = THREE.ClampToEdgeWrapping;
  const glass = () => new THREE.ShaderMaterial({
    uniforms: { profile: { value: profile }, label: { value: label }, neck: { value: neck }, room: { value: null }, studio: { value: studio }, away: { value: 0 }, toRoom: { value: new THREE.Matrix3() }, back: { value: new THREE.Matrix4() }, rot: { value: new THREE.Matrix3() }, up: { value: new THREE.Vector3(0, 1, 0) }, gain: { value: 1 } },
    vertexShader: "varying vec3 vp; void main(){ vp=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `
      precision highp float; varying vec3 vp; uniform sampler2D profile,label,neck; uniform samplerCube room,studio; uniform float away,gain; uniform mat3 toRoom,rot; uniform mat4 back; uniform vec3 up;
      const float NG=1.52,NB=1.34,FILL=${FILL.toFixed(2)};
      const vec3 GLASS=vec3(2.9,.5,3.3),BEER=vec3(.02,.05,.2);
      vec2 rad(float y){ float f=clamp(y/${last.toFixed(1)},0.,1.)*${(N - 1).toFixed(1)}, i=floor(f); vec2 a=texelFetch(profile,ivec2(int(i),0),0).rg,b=texelFetch(profile,ivec2(min(int(i)+1,${N - 1}),0),0).rg; return mix(a,b,f-i); }
      float outer(vec3 p){ return max((length(p.xz)-rad(p.y).x)*.93,-p.y); }
      float inner(vec3 p){ float r=length(p.xz), a=(r-rad(p.y).y)*.93, b=.62+.55*exp(-r*r*.45)-p.y, k=.5, h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
      vec3 nOut(vec3 p){ if(p.y<.03) return vec3(0.,-1.,0.); float e=.05, d=(rad(p.y+e).x-rad(p.y-e).x)/(2.*e); return normalize(vec3(p.x,-d*length(p.xz),p.z)); }
      vec3 nIn(vec3 p){ vec2 e=vec2(.02,-.02); return normalize(e.xyy*inner(p+e.xyy)+e.yyx*inner(p+e.yyx)+e.yxy*inner(p+e.yxy)+e.xxx*inner(p+e.xxx)); }
      vec3 light(vec3 d,float lod){ vec3 w=normalize(rot*d); vec3 a=textureLod(room,toRoom*w,lod).rgb, b=textureLod(studio,w,lod).rgb; a=mix(a,vec3(dot(a,vec3(.3,.45,.25))),.45)*2.1; return mix(a,b*.85,away); }
      float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      // water drops: slope of a scatter of small domes, in centimetres round and up the glass
      vec2 drops(vec2 u,float size,float fill){ vec2 g=vec2(0.),c=floor(u/size); for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 k=c+vec2(i,j); float h=hash(k+size*71.); if(h>fill) continue; vec2 o=(k+.5+.7*(vec2(hash(k+3.7),hash(k+9.1))-.5))*size; float r=size*(.16+.3*hash(k+5.3)); vec2 d=(u-o)*vec2(1.,.86); float q=length(d)/r; if(q<1.) g+=d/r*.95*smoothstep(1.,.86,q); } return g; }
      vec4 over(sampler2D t,vec2 uv){ return (uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?vec4(0.):texture2D(t,uv); }
      void main(){
        vec3 p=vp*${(1 / cm).toFixed(1)}, eye=(back*vec4(cameraPosition,1.)).xyz*${(1 / cm).toFixed(1)}, rd=normalize(p-eye), n=nOut(p), flat_=n;
        float ang=atan(p.x,p.z), R=rad(p.y).x; vec2 s=vec2(ang*3.06,p.y); vec2 g=drops(s,.8,.16)+drops(s+7.3,.42,.2); g*=step(.35,p.y)*smoothstep(22.,20.,p.y);
        vec3 tx=normalize(vec3(p.z,0.,-p.x)), ty=normalize(cross(n,tx)); if(ty.y<0.) ty=-ty; n=normalize(n+tx*g.x+ty*g.y); if(dot(n,rd)>-.02) n=normalize(n-rd*(dot(n,rd)+.04));
        float cosi=-dot(n,rd), f0=.043, fr=f0+(1.-f0)*pow(1.-cosi,5.); vec3 shine=light(reflect(rd,n),0.)*fr;
        vec3 q=p-flat_*.012, d=refract(rd,n,1./NG), T=vec3(1.-fr), got=vec3(0.); int in_=0, hits=0; bool liquid=false; float w=1.;
        for(int i=0;i<110;i++){
          if(in_==0){
            float a=-outer(q),b=inner(q),t=min(a,b);
            if(t>.004){ t=max(t,.01); q+=d*t; T*=exp(-GLASS*t); continue; }
            if(++hits>9) break;
            if(b<a){ vec3 m=nIn(q); liquid=dot(q-vec3(0.,FILL,0.),up)<0.; vec3 e=refract(d,m,NG/(liquid?NB:1.)); if(dot(e,e)<.5||dot(d,m)>0.){ d=reflect(d,m); q+=m*.02; } else { d=e; q-=m*.02; in_=1; } }
            else { vec3 m=nOut(q); vec3 e=refract(d,-m,NG); if(dot(e,e)<.5||dot(d,m)<0.){ d=reflect(d,m); q-=m*.02; } else { // out through the far side
                float c=1.-abs(dot(d,m)), y=(q.y-2.8)/7.7, x=atan(q.x,-q.z)*3.06/5.2; vec2 l=vec2(x,y-.5); float lab=1.-smoothstep(.40,.42,length(vec2(l.x,max(abs(l.y)-.12,0.)))); // the back label blocks most light
                got+=T*light(e,0.)*(1.-.8*pow(c,5.))*(1.-.8*lab); w=0.; break; } }
          } else {
            float a=-inner(q), h=dot(q-vec3(0.,FILL,0.),up), v=dot(d,up), b=-h/v; bool cross_=b>0.; float t=cross_?min(a,b):a;
            if(a>.004&&!(cross_&&b<.004)){ t=max(t,.004); q+=d*t; if(liquid) T*=exp(-BEER*t); continue; }
            if(++hits>9) break;
            if(cross_&&b<.004){ vec3 m=v>0.?-up:up; vec3 e=refract(d,m,liquid?NB:1./NB); e=mix(d,e,smoothstep(0.,.5,a)); if(dot(e,e)<.5){ d=reflect(d,m); q+=m*.01; } else { d=e; q-=m*.012; liquid=!liquid; } }
            else { vec3 m=nIn(q); vec3 e=refract(d,-m,(liquid?NB:1.)/NG); if(dot(e,e)<.5){ d=reflect(d,m); q-=m*.02; } else { d=e; q+=m*.02; in_=0; } }
          }
        }
        got+=w*T*light(d,3.)*.5; vec3 col=got+shine*1.25;
        // print: silver and green ink on the glass
        vec4 k=over(label,vec2(ang*3.06/7.8+.5,(p.y-2.1)/8.6)), k2=over(neck,vec2(ang*R/1.42+.5,(p.y-14.9)/5.7)); if(k2.a>k.a) k=k2;
        if(k.a>.01){ vec3 base=k.rgb; float lum=dot(base,vec3(.3,.5,.2)), sat=max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b)), silver=smoothstep(.35,.6,lum)*(1.-smoothstep(.2,.4,sat)); vec3 rr=reflect(rd,n), diff=vec3(.42)+light(n,6.)*.45+light(-rd,6.)*.35, ink=base*(diff*mix(1.05,.55,silver)+light(rr,4.5)*mix(.05,.75,silver))+got*.25*silver+shine*.8; col=mix(col,ink,k.a*mix(1.,.93,silver)); }
        gl_FragColor=vec4(col*gain,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return () => { // one material per bottle: each sees the lights from where it stands
    const b = new THREE.Group(), m = glass(), skin = new THREE.Mesh(body, m), c = new THREE.Mesh(crown, [cap, topM, cap]), q = new THREE.Quaternion(), e = new THREE.Matrix4(); c.position.y = 22.75 * cm; b.add(skin, c); b.glass = m.uniforms;
    b.sync = (room) => { b.updateWorldMatrix(true, true); const u = m.uniforms; u.back.value.copy(skin.matrixWorld).invert(); skin.getWorldQuaternion(q); u.rot.value.setFromMatrix4(e.makeRotationFromQuaternion(q)); u.up.value.set(0, 1, 0).applyQuaternion(q.invert()); room.getWorldQuaternion(q); u.toRoom.value.setFromMatrix4(e.makeRotationFromQuaternion(q.invert())); };
    return b;
  };
}
/* What the glass sees around it: the light set for a bottle photograph (a glowing sheet behind, tall soft boxes at the sides). */
export function bottleStudio(renderer) {
  const sc = new THREE.Scene(), box = (w, h, x, y, z, draw, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: paint(256, 256, draw), side: THREE.DoubleSide, toneMapped: false, transparent: true, depthWrite: false })); m.material.color.setScalar(k); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  sc.background = new THREE.Color(0.035, 0.04, 0.045);
  const soft = (c0, c1, e = 0) => (x) => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, c0); g.addColorStop(0.6, c1); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }, sheet = (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, "rgba(255,255,255,.0)"); g.addColorStop(0.12, "#fff"); g.addColorStop(0.88, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
  box(15, 17, -1.5, 0.5, -9, soft("#ffffff", "#c9d6cc"), 5.5); box(2.2, 13, -8, 1.5, 3.5, sheet, 9); box(1, 12, 7.6, 1, 3, sheet, 8); box(8, 5, 0, 10, 2, soft("#fff", "#ccc"), 4); box(10, 3, 0, -9, 3, soft("#fff", "#bbb"), 0.6);
  return shotFrom(renderer, sc, new THREE.Vector3(), 512);
}
export function shotFrom(renderer, scene, at, size = 256) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.02, 60, rt), tone = renderer.toneMapping; cam.position.copy(at); renderer.toneMapping = THREE.NoToneMapping; cam.update(renderer, scene); renderer.toneMapping = tone; return rt.texture;
}
