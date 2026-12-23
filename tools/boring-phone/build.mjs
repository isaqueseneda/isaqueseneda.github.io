// npm run build: bundles three.js and the phone into boring-phone-3d.js, for the previews here only (the site uses tools/lab3d)
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
await build({ entryPoints: [here + "src/index.js"], outfile: here + "boring-phone-3d.js", bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "linked", logLevel: "info" });

// one self-contained page, to look at the phone on any device
import { readFile, writeFile, readdir } from "node:fs/promises";
const dir = here + "../../images/3d/boring-phone/", tex = {};
for (const f of await readdir(dir)) if (f.endsWith(".webp")) tex[f.slice(0, -5)] = "data:image/webp;base64," + (await readFile(dir + f)).toString("base64");
const js = (await readFile(here + "boring-phone-3d.js", "utf8")).replace(/<\/script/g, "<\\/script").replace(/export\s*\{\s*(\w+)\s+as\s+mountBoringPhone\s*\};?/, "window.mountBoringPhone=$1;");
await writeFile(here + "preview-standalone.html", `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Boring Phone in 3D</title><meta name="claude:search" content="A 3D model of The Boring Phone, a clear plastic flip phone with a green pixel screen. Drag to turn it any way round, tap to open or close it. Interactive three.js product viewer on a light grey page.">
<style>html,body{margin:0;height:100%;background:#e4e3de;color:#262626;overflow:hidden;font:13px/1.4 ui-monospace,Menlo,monospace}#p{position:fixed;inset:0}#h{position:fixed;left:0;right:0;bottom:22px;text-align:center;pointer-events:none}</style></head><body><div id="p"></div><div id="h">Drag to turn. Tap to open.</div>
<script type="module">${js}</script><script type="module">const T=${JSON.stringify(tex)};window.api=await window.mountBoringPhone(document.getElementById("p"),{assets:f=>T[f]});document.documentElement.dataset.ready="1"</script></body></html>`);
