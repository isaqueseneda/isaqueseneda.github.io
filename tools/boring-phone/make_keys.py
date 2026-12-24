"""The numbers on the keys, laid out as on the campaign picture (images/phone.png): letters beside the digits. Keeps the soft keys above them.
  python3 make_keys.py      rewrites images/3d/boring-phone/keys.webp"""
import os, math
from PIL import Image, ImageDraw, ImageFont
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../images/3d/boring-phone/keys.webp"); old = Image.open(P).convert("L"); W, H = old.size; k = W / 480
im = Image.new("L", (W, H), 0); im.paste(old.crop((0, 0, W, int(292 * k))), (0, 0)); d = ImageDraw.Draw(im); F = lambda s: ImageFont.truetype("/System/Library/Fonts/Supplemental/DIN Alternate Bold.ttf", int(s * k)); big, small = F(92), F(31)
for i, (n, t) in enumerate((("1", ""), ("2", "abc"), ("3", "def"), ("4", "ghi"), ("5", "jkl"), ("6", "mno"), ("7", "pqrs"), ("8", "tuv"), ("9", "wxyz"), ("*", ""), ("0", ""), ("#", ""))):
    cx, base = (85 + 155 * (i % 3)) * k, (402 + 149.5 * (i // 3)) * k; a, b = big.getlength(n), small.getlength(t); gap = 7 * k; back = n in "9#" ; w = a + (gap + b if t else gap + 34 * k if n not in "*" else 0); x = cx - w / 2
    if n == "*": d.polygon([(cx + (37 if j % 2 == 0 else 14.5) * k * math.sin(j * math.pi / 5), base - 32 * k - (37 if j % 2 == 0 else 14.5) * k * math.cos(j * math.pi / 5)) for j in range(10)], fill=255); continue
    nx, tx = (x + w - a, x) if back else (x, x + a + gap); d.text((nx, base), n, font=big, fill=255, anchor="ls")
    if t: d.text((tx, base - 3 * k), t, font=small, fill=255, anchor="ls")
    y = base - 13 * k; q = int(3.2 * k)
    if n == "1": [d.ellipse([tx + j * 15 * k, y - 7 * k, tx + (j * 15 + 14) * k, y + 7 * k], outline=255, width=q) for j in (0, 1)]; d.line([tx + 7 * k, y + 6 * k, tx + 22 * k, y + 6 * k], fill=255, width=q)
    if n == "0": d.line([(tx, y - 2 * k), (tx, y + 7 * k), (tx + 26 * k, y + 7 * k), (tx + 26 * k, y - 2 * k)], fill=255, width=q)
    if n == "#": d.polygon([(tx + 8 * k, y - 12 * k), (tx + 17 * k, y), (tx - k, y)], outline=255, width=q); d.rectangle([tx + 4 * k, y, tx + 12 * k, y + 8 * k], outline=255, width=q); d.ellipse([tx + 20 * k, y + 2 * k, tx + 28 * k, y + 9 * k], fill=255); d.line([(tx + 27 * k, y + 5 * k), (tx + 27 * k, y - 11 * k), (tx + 33 * k, y - 6 * k)], fill=255, width=q)
im.convert("RGB").save(P, quality=88, method=6); im.resize((480, 910)).save("/tmp/keys-new.png")
