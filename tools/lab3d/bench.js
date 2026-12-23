// Dev only, in preview.html: bench([[name, {h, on, yaw, ...}], ...], columns, width, height, share) draws poses side by side.
async (views, cols, w, h, share = 0.6, scale = 0.5, bg = "#f0f0ee") => {
  const st = await window.L.getStage(); let c = document.getElementById("b"); if (!c) { c = document.createElement("canvas"); c.id = "b"; document.body.prepend(c); }
  c.width = cols * w; c.height = Math.ceil(views.length / cols) * h; c.style.cssText = `position:fixed;left:0;top:0;width:${c.width * scale}px`; const x = c.getContext("2d"), el = document.createElement("div"); el.style.background = bg; document.body.append(el); const out = [];
  for (const [i, [name, s]] of views.entries()) {
    const o = await st.load(name); const k = document.createElement("canvas"); k.width = w; k.height = h; const e = { el, name, canvas: k, ctx: k.getContext("2d"), view: { w, h, r: 1, sh: h * share, cx: w / 2, cy: h / 2 }, s: { h: 0, vh: 0, on: 0, yaw: 0, q: null, time: 1, px: 0, py: 0, sx: 0, sy: 0, ...s } };
    if (name === "barxp" && s.h) for (let j = 0; j < 60; j++) st.draw(e); st.draw(e); x.fillStyle = bg; x.fillRect((i % cols) * w, Math.floor(i / cols) * h, w, h); x.drawImage(k, (i % cols) * w, Math.floor(i / cols) * h);
    const d = e.ctx.getImageData(0, 0, w, h).data, b = [w, h, 0, 0]; const R = d[0], G = d[1], B = d[2], A = d[3]; for (let q = 0; q < d.length; q += 4) if (A > 128 ? Math.abs(d[q] - R) + Math.abs(d[q + 1] - G) + Math.abs(d[q + 2] - B) > 14 : d[q + 3] > 128) { const px = (q / 4) % w, py = (q / 4 / w) | 0; if (px < b[0]) b[0] = px; if (px > b[2]) b[2] = px; if (py < b[1]) b[1] = py; if (py > b[3]) b[3] = py; } out.push([name, b.map((v, j) => +(v / (j % 2 ? h : h)).toFixed(4)), st.renderer.info.render.triangles]);
  } return out; }
