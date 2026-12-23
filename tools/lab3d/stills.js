// Dev only, in preview.html (served by serve.py): renders the still pictures from the 3D objects, in the crop the pages use.
async (list) => {
  const st = await window.L.getStage(), out = [];
  const shot = (name, w, h, bg) => { const el = document.createElement("div"); el.style.background = bg; document.body.append(el); const k = document.createElement("canvas"); k.width = w * 2; k.height = h * 2; const o = st.objects.get(name), was = o.paper; o.paper = true; st.draw({ el, name, canvas: k, ctx: k.getContext("2d"), view: { w, h, r: 2, sh: h, cx: w / 2, cy: h / 2 }, s: { h: 0, vh: 0, on: 0, yaw: 0, q: null, time: 0, px: 0, py: 0, sx: 0, sy: 0 } }); o.paper = was; el.remove(); return k; };
  for (const [name, file, w, h, q = 0.9] of list) {
    await st.load(name); const a = shot(name, w, h, "#ffffff"), b = shot(name, w, h, "#000000"), W = w * 2, H = h * 2, A = a.getContext("2d").getImageData(0, 0, W, H), B = b.getContext("2d").getImageData(0, 0, W, H), P = A.data, Q = B.data;
    for (let i = 0; i < P.length; i += 4) { const al = 255 - Math.max(0, Math.min(P[i] - Q[i], P[i + 1] - Q[i + 1], P[i + 2] - Q[i + 2])); for (let c = 0; c < 3; c++) P[i + c] = al ? Math.min(255, (Q[i + c] * 255) / al) : 0; P[i + 3] = al < 5 ? 0 : al; } // seen on white and on black: the difference is the transparency
    const f = document.createElement("canvas"); f.width = W; f.height = H; f.getContext("2d").putImageData(A, 0, 0); const o = document.createElement("canvas"); o.width = w; o.height = h; const x = o.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(f, 0, 0, w, h);
    const blob = await new Promise((r) => o.toBlob(r, "image/webp", q)); const res = await fetch("/images/3d/" + file + ".webp", { method: "PUT", body: blob }); out.push([file, Math.round(blob.size / 1024) + " KB", res.status]);
  } return out; }
