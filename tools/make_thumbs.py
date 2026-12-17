#!/usr/bin/env python3
"""Small, well-compressed copies of every picture the site shows small, so a 100 px thumbnail never loads a
3,000 px original.

    python3 tools/make_thumbs.py            # make or refresh the copies, print a before/after table
    python3 tools/make_thumbs.py --apply    # also point about.html at them (and lazy-load those pictures)

What it covers (about.html, the only page with many small pictures):
  - the project thumbs (<img class="cv-thumb-img ...">): shown about 100 px wide, so copies fit 220 px wide (sharp on
    a 2x screen), at most 480 px tall;
  - the employer and school logos (<img class="cv-institution-icon">): shown 14 px, so copies are 48 px;
  - the portrait at the foot of the page (<img class="image-4">): shown about 264 px, so the copy is 540 px.
The homepage cards are 3D now; their stills are made small by the 3D pipeline (images/3d/*-still.webp).

Copies go to images/thumbs/<original name>.webp, with images/thumbs/manifest.json saying which original each came
from and how big both are. Originals are never changed or deleted. Pictures that are already small WebP files, SVGs
and outside addresses are left as they are. Needs Pillow with WebP (python3 -c "import PIL.features as f;
print(f.check('webp'))").
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "images" / "thumbs"
PAGE = ROOT / "about.html"
KINDS = {  # class on the <img> -> (max width, max height) of the copy
    "cv-thumb-img": (220, 480),
    "cv-institution-icon": (48, 48),
    "image-4": (540, 540),          # the portrait at the foot of the page, shown about 264 px
}
IMG = re.compile(r'<img\b[^>]*>', re.S)


def kind_of(tag):
    cls = re.search(r'class="([^"]*)"', tag)
    if not cls:
        return None
    for k in KINDS:
        if k in cls.group(1).replace(";", " ").split():
            return k
    return None


def make(src_rel, box):
    src = ROOT / src_rel
    out = OUT / (Path(src_rel).stem + ".webp")
    im = Image.open(src)
    im.seek(0)  # first frame of a GIF
    im = im.convert("RGBA")
    k = min(box[0] / im.width, box[1] / im.height, 1.0)
    if k < 1.0:
        # premultiplied, so transparent edges keep their own colour (no dark fringe)
        im = im.convert("RGBa").resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS).convert("RGBA")
    has_alpha = im.getchannel("A").getextrema()[0] < 255
    OUT.mkdir(parents=True, exist_ok=True)
    if has_alpha:
        im.save(out, "WEBP", quality=82, method=6, alpha_quality=90)
    else:
        im.convert("RGB").save(out, "WEBP", quality=82, method=6)
    return out, im.size


def main():
    apply = "--apply" in sys.argv
    html = PAGE.read_text()
    manifest, rows, swaps = {}, [], {}
    for tag in IMG.findall(html):
        kind = kind_of(tag)
        m = re.search(r'\bsrc="([^"]+)"', tag)
        if not kind or not m:
            continue
        src = m.group(1)
        if src.startswith("images/thumbs/"):
            # already a copy: list it in the manifest with its original (found by name), so the manifest always
            # describes every copy the page uses
            stem = Path(src).stem
            orig = next((f for f in sorted((ROOT / "images").rglob(stem + ".*")) if "thumbs" not in f.parts and "3d" not in f.parts), None)
            if orig and (ROOT / src).is_file():
                o = orig.relative_to(ROOT).as_posix()
                manifest[o] = {"thumb": src, "kind": kind, "size": list(Image.open(ROOT / src).size),
                               "bytes_before": orig.stat().st_size, "bytes_after": (ROOT / src).stat().st_size}
            continue
        if src.startswith(("http://", "https://", "data:")) or src.endswith(".svg") or src.startswith("images/3d/"):
            continue
        if not (ROOT / src).is_file():
            rows.append((src, "missing", 0, 0))
            continue
        if src in manifest:
            continue
        out, size = make(src, KINDS[kind])
        before, after = (ROOT / src).stat().st_size, out.stat().st_size
        if after >= before:  # the original is already smaller: keep using it
            out.unlink()
            rows.append((src, "kept (already small)", before, before))
            continue
        rel = out.relative_to(ROOT).as_posix()
        manifest[src] = {"thumb": rel, "kind": kind, "size": list(size), "bytes_before": before, "bytes_after": after}
        swaps[src] = rel
        rows.append((src, rel, before, after))
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")

    if apply:
        def swap(match):
            tag = match.group(0)
            m = re.search(r'\bsrc="([^"]+)"', tag)
            if not kind_of(tag) or not m or m.group(1) not in swaps:
                return tag
            tag = tag.replace(f'src="{m.group(1)}"', f'src="{swaps[m.group(1)]}"', 1)
            if "loading=" not in tag:
                tag = tag.replace("<img", '<img loading="lazy" decoding="async"', 1)
            return tag
        PAGE.write_text(IMG.sub(swap, html))

    total_b = sum(r[2] for r in rows)
    total_a = sum(r[3] for r in rows)
    for src, what, b, a in rows:
        print(f"{b / 1024:8.0f} KB -> {a / 1024:6.0f} KB  {src}  ->  {what}")
    print(f"{total_b / 1024:8.0f} KB -> {total_a / 1024:6.0f} KB  total ({len(rows)} pictures){'  [about.html updated]' if apply else ''}")


if __name__ == "__main__":
    main()
