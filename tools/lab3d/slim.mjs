// Makes the downloaded and generated models small enough for the web (needs @gltf-transform/core, /extensions, /functions, meshoptimizer, sharp).
// node slim.mjs <in> <out.glb> <kind> <triangles> <texture px>
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, textureCompress, meshopt, getBounds } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer"; import sharp from "sharp"; import { statSync } from "node:fs";
const [, , src, out, kind, tris, px] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(); let total = 0;
for (const n of root.listNodes()) {
  const m = n.getMesh(); if (!m) continue; const p = m.listPrimitives()[0], mat = p.getMaterial(), names = `${n.getName()} | ${mat?.getName()}`; let drop = false;
  if (kind === "ipad") { const b = getBounds(n), cx = (b.min[0] + b.max[0]) / 2; drop = /\| (Custom|Plastic_2)$|^Object_12_Plastic_0 /.test(names) || cx > 0.65 || cx < 0.42; }
  if (kind === "macbook") drop = mat?.getAlphaMode() === "BLEND" || /^Object_(26|40|30|54|82) /.test(names);
  if (drop) { n.dispose(); continue; }
  for (const q of m.listPrimitives()) { for (const s of q.listSemantics()) if (!["POSITION", "NORMAL", "TEXCOORD_0"].includes(s)) q.setAttribute(s, null); total += (q.getIndices()?.getCount() ?? 0) / 3; }
}
if (kind === "macbook") for (const m of root.listMaterials()) { m.setNormalTexture(null); if (m.getMetallicRoughnessTexture()) { m.setMetallicRoughnessTexture(null); m.setRoughnessFactor(Math.max(0.45, m.getRoughnessFactor())); } m.setEmissiveTexture(null); m.setOcclusionTexture(null); }
await doc.transform(prune(), dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, tris / total), error: kind === "scan" ? 0.004 : 0.0006 }), prune(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [+px, +px], quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(out, doc); let left = 0; for (const m of root.listMeshes()) for (const q of m.listPrimitives()) left += q.getIndices().getCount() / 3;
console.log(out.split("/").pop(), Math.round(total), "to", left, "triangles,", Math.round(statSync(out).size / 1024), "KB");
