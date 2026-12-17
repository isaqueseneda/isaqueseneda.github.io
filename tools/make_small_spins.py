"""Small copies of the 3D turn sheets for the about page, whose thumbs are only 42 to 64 px tall.

The full sheets (images/3d/*-spin.webp, 10 x 6 frames, cells about 450 px tall) are sized for the homepage cards.
The about page would download the same 0.2 to 0.8 MB for a 60 px thumb. This script shrinks every cell to
CELL_H px tall (enough for a sharp 64 px thumb on a 2x screen) and writes images/3d/<name>-spin-sm.webp.
js/thumbnails-component.js uses the -sm sheet for any .cv-thumb.

python3 tools/make_small_spins.py            # all sheets
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
D3 = ROOT / "images" / "3d"
COLS, ROWS, CELL_H = 10, 6, 140

for sheet_path in sorted(D3.glob("*-spin.webp")):
    sheet = Image.open(sheet_path).convert("RGBA")
    cw, ch = sheet.width // COLS, sheet.height // ROWS
    assert cw * COLS == sheet.width and ch * ROWS == sheet.height, f"{sheet_path.name}: not a 10 x 6 grid"
    k = CELL_H / ch
    nw, nh = max(1, round(cw * k)), CELL_H
    out = Image.new("RGBA", (nw * COLS, nh * ROWS))
    for i in range(COLS * ROWS):
        x, y = (i % COLS), (i // COLS)
        cell = sheet.crop((x * cw, y * ch, (x + 1) * cw, (y + 1) * ch))
        # premultiplied resize, so transparent edges do not turn dark
        r, g, b, a = cell.split()
        pm = Image.merge("RGBA", (r, g, b, a)).convert("RGBa").resize((nw, nh), Image.LANCZOS).convert("RGBA")
        out.paste(pm, (x * nw, y * nh))
    dst = sheet_path.with_name(sheet_path.name.replace("-spin.webp", "-spin-sm.webp"))
    with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
        out.save(tmp.name)
        subprocess.run(["cwebp", "-quiet", "-q", "82", "-alpha_q", "90", "-m", "6", tmp.name, "-o", str(dst)], check=True)
    print(f"{dst.name}: cell {nw}x{nh}, {sheet_path.stat().st_size // 1024} KB -> {dst.stat().st_size // 1024} KB", file=sys.stderr)
