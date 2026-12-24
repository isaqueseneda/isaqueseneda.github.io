"""Packs ice.py's pictures into what the site loads: python3 pack.py <folder>"""
import sys, os
from PIL import Image
d = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../images/3d/lab/"); v = [Image.open(f"{d}/view-{i}.png").convert("RGB") if os.path.exists(f"{d}/view-{i}.png") else Image.open(f"{d}/view-0.png").convert("RGB") for i in range(8)]; n = 512
a = Image.new("RGB", (4 * n, 2 * n)); [a.paste(im.resize((n, n), Image.LANCZOS), ((i % 4) * n, (i // 4) * n)) for i, im in enumerate(v)]; a.save(out + "ice-views.webp", quality=86, method=6)
Image.open(f"{d}/height.png").convert("L").save(out + "ice-height.webp", lossless=True); print([os.path.getsize(out + f) for f in ("ice-views.webp", "ice-height.webp")])
