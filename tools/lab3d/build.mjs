// npm run build: writes js/lab3d/ (clips.js loads with the page; lab.js, the engine and each object only when a visitor asks for 3D mode)
import { build } from "esbuild"; import { fileURLToPath } from "node:url"; import { rmSync, readdirSync, statSync } from "node:fs";
const here = fileURLToPath(new URL(".", import.meta.url)), out = here + "../../js/lab3d"; rmSync(out, { recursive: true, force: true });
await build({ entryPoints: [here + "src/clips.js", here + "src/lab.js"], outdir: out, bundle: true, splitting: true, minify: true, format: "esm", target: "es2022", legalComments: "none", chunkNames: "[name]-[hash]", nodePaths: [here + "node_modules"], alias: { three: here + "node_modules/three" }, banner: { js: "/* source: tools/lab3d (three.js r188, MIT) */" } });
for (const f of readdirSync(out).sort()) console.log(f, Math.round(statSync(out + "/" + f).size / 1024) + " KB");
