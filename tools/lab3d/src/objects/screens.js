// Finds where a model's screen is once the object is framed, so the camera can fly to a spot on it.
import * as THREE from "three";
export function screenOf(mesh, f) { // corners in the space the camera works in, at rest
  f.set({ yaw: 0, q: null }); f.holder.updateMatrixWorld(true); const p = mesh.geometry.attributes.position, pts = []; for (let i = 0; i < p.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
  const box = new THREE.Box3().setFromPoints(pts), mid = box.getCenter(new THREE.Vector3()), top = pts.reduce((a, b) => (b.y > a.y ? b : a)), low = pts.reduce((a, b) => (b.y < a.y ? b : a));
  { // lay the picture straight on the screen (model files squeeze their own picture coordinates)
    const dy = top.y - low.y, uv = new Float32Array(pts.length * 2); pts.forEach((q, i) => { uv[i * 2] = (q.x - box.min.x) / (box.max.x - box.min.x); uv[i * 2 + 1] = (q.y - low.y) / dy; }); mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  const up = new THREE.Vector3(0, top.y - low.y, top.z - low.z), height = up.length(); up.normalize(); const right = new THREE.Vector3(1, 0, 0), normal = right.clone().cross(up), width = box.max.x - box.min.x;
  return { width, height, normal, up, right, at: (u, v) => mid.clone().addScaledVector(right, (u - 0.5) * width).addScaledVector(up, (0.5 - v) * height) };
}
/* Fly in front of a spot. show and tall: the part of the screen (shares of its width and height) to frame. fit "all" keeps the whole
   part in view on any card shape; fit "fill" lets the longer side run out of the card. */
export function fly(cam, scr, h, { u, v, show, tall, fit = "all", wide = 1.7, sx = 0, sy = 0, lift = 0 }) {
  if (h <= 0) return; const t = scr.at(u, v), fov = cam.half * wide, dw = (scr.width * show) / 2 / (fov * cam.aspect), dh = (scr.height * tall) / 2 / fov, d = fit === "all" ? Math.max(dw, dh) : Math.min(dw, dh);
  const p = t.clone().addScaledVector(scr.normal, d).addScaledVector(scr.right, -sx * d * 0.16).addScaledVector(scr.up, -sy * d * 0.1 + lift * d);
  cam.pos.lerp(p, h); cam.look.lerp(t, h); cam.wide = 1 + (wide - 1) * h; cam.centre = h;
}
