// npm run build: writes js/lab3d/ (clips.js loads with the page; lab.js, the engine and each object only when a visitor asks for 3D mode)
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import { rmSync, readdirSync, statSync } from "node:fs";
const here = fileURLToPath(new URL(".", import.meta.url)), out = here + "../../js/lab3d"; rmSync(out, { recursive: true, force: true });
await build({ entryPoints: [here + "src/clips.js", here + "src/lab.js"], outdir: out, bundle: true, splitting: true, minify: true, format: "esm", target: "es2022", legalComments: "none", chunkNames: "[name]-[hash]", nodePaths: [here + "node_modules"], alias: { three: here + "node_modules/three" }, banner: { js: "/* source: tools/lab3d (three.js r188, MIT) */" } });
for (const f of readdirSync(out).sort()) console.log(f, Math.round(statSync(out + "/" + f).size / 1024) + " KB");

// Every page asks for these files by their content (?v=…), so an ordinary reload always shows the latest version, never a kept old copy.
{ const { readFileSync, writeFileSync } = await import("node:fs"), { createHash } = await import("node:crypto"), root = here + "../../", sum = (...f) => { const h = createHash("md5"); f.forEach((x) => h.update(readFileSync(x))); return h.digest("hex").slice(0, 8); }, put = (f, make) => { const a = readFileSync(f, "utf8"), b = make(a); if (a !== b) writeFileSync(f, b); };
  const lab = sum(...readdirSync(out).sort().map((f) => out + "/" + f)), component = root + "js/thumbnails-component.js"; put(component, (t) => t.replace(/(lab3d\/clips\.js)(\?v=\w+)?/, `$1?v=${lab}`));
  for (const page of readdirSync(root).filter((f) => f.endsWith(".html"))) put(root + page, (t) => ["css/isaque4.webflow.css", "css/dark-mode.css", "js/thumbnails-component.js"].reduce((a, f) => a.replace(new RegExp(`((?:href|src)=")${f.replace(/\./g, "\\.")}(\\?v=\\w+)?"`, "g"), `$1${f}?v=${sum(root + f)}"`), t)); }
