"""Graphics for the 3D Boring Phone, taken from the campaign photos and film: straightened, then turned into clean ink masks.

python3 tools/boring-phone/make_textures.py <folder with the reference pictures>
The references are listed in tools/boring-phone/README.md. Output: images/3d/boring-phone/*.webp
"""
import sys, random, math
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
REF = Path(sys.argv[1]); OUT = ROOT / "images/3d/boring-phone"; FONTS = Path(__file__).parent / "fonts"
rd = lambda p: cv2.imread(str(p)).astype(np.float32)[:, :, ::-1]
smooth = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def save(name, a, q=90):
    im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    im.save(OUT / name, quality=q, method=6); print(name, im.size, (OUT / name).stat().st_size // 1024, "KB")

def warp(img, src, dst, size):
    H, _ = cv2.findHomography(np.float32(src), np.float32(dst))
    return cv2.warpPerspective(img, H, size, flags=cv2.INTER_LANCZOS4)

def font(name, size, **axes):
    f = ImageFont.truetype(str(FONTS / name), size)
    if axes: f.set_variation_by_axes(list(axes.values()))
    return f

LIGHT, DARK = np.float32([150, 246, 160]), np.float32([13, 34, 20])
def lcd(ink):  # the green of the screens is a little uneven, paler towards the top right
    h, w = ink.shape; y, x = np.mgrid[0:h, 0:w] / np.float32([h, w]).reshape(2, 1, 1)
    pale = np.clip(.75 * x + .55 * (1 - y) - .45, 0, 1)[..., None]
    lit = LIGHT * (1 - pale) + np.float32([188, 246, 190]) * pale
    return lit * (1 - ink[..., None]) + DARK * ink[..., None]

# cover screen: two hands and two bottles, from the film (t = 65.5 s)
f = rd(REF / "hi/t65.5.jpg")
c = warp(f, [(853.6, 431), (1116.4, 431), (1116.4, 756.4), (853.6, 756.4)], [(0, 0), (1024, 0), (1024, 1268), (0, 1268)], (1024, 1268))
save("cover-screen.webp", lcd(1 - smooth(c[..., 1], 95, 165)))

# main screen: the menu, from the press photo (black glass 47.5 x 69 mm)
o = rd(REF / "ref/open.png")
q = [(60 + x / 2, 190 + y / 2) for x, y in [(33, 103), (948, 25), (1058, 1318), (148, 1395)]]
W, H = 1024, 1488
m = warp(o, q, [(0, 0), (W, 0), (W, H), (0, H)], (W, H)); m = cv2.GaussianBlur(m, (0, 0), 2.2)
lit = smooth(m[..., 1] - .25 * m[..., 0], 70, 120); lit[int(H * .905):] = 0
b = 14; lit[:b] = 0; lit[:, :b] = 0; lit[:, -b:] = 0
blk = np.full((H, W, 3), (9, 10, 10), np.float32); blk[int(H * .898):-b, b:-b] = (58, 59, 58)
save("main-screen.webp", blk * (1 - lit[..., None]) + lcd(np.zeros((H, W), np.float32)) * lit[..., None])

# key legends: x -24..24 mm, y 41..-50 mm, 30 px per mm
K = 30; k = lambda x, y: ((x + 24) * K, (41 - y) * K)
pairs = [((388, 920), (-7.7, -4.5)), ((687, 900), (7.7, -4.5)), ((118, 942), (-23, -4.5)), ((980, 877), (23, -4.5)),
         ((137, 1225), (-23, -19.4)), ((415, 1205), (-7.7, -19.4)), ((712, 1182), (7.7, -19.4)), ((1000, 1160), (23, -19.4)),
         ((160, 1505), (-23, -34.5)), ((440, 1490), (-7.7, -34.5)), ((735, 1467), (7.7, -34.5)), ((1022, 1445), (23, -34.5)),
         ((70, 277), (-23.2, 31.5)), ((85, 438), (-23.2, 22)), ((925, 210), (23.2, 31.5)), ((938, 373), (23.2, 22)), ((505, 320), (0, 27))]
kk = warp(o, [(140 + a[0] / 2, 1070 + a[1] / 2) for a, _ in pairs], [k(*b) for _, b in pairs], (48 * K, 91 * K))
kk = cv2.GaussianBlur(kk, (0, 0), K * .05)
ink = smooth(kk[..., 1] - .5 * (kk[..., 0] + kk[..., 2]), 26, 66)
n, lab, st, _ = cv2.connectedComponentsWithStats((ink > .3).astype(np.uint8))
for i in range(1, n):
    if st[i, 4] < 90: ink[lab == i] = 0
ink[: int(1.5 * K)] = 0
# The photo gives every position and size (ink above); the characters are then set in type, so they stay sharp up close.
SS = 2; ki = Image.new("L", (48 * K * SS, 91 * K * SS), 0); kd = ImageDraw.Draw(ki)
kp = lambda x, y: ((x + 24) * K * SS, (41 - y) * K * SS); mm = K * SS
def put(txt, cx, cy, hmm, wght, wmm=None):  # centred on the ink's own box
    fnt = font("Urbanist.ttf", int(hmm * mm * 1.42), wght=wght); bb = fnt.getbbox(txt); g = Image.new("L", (bb[2] - bb[0], bb[3] - bb[1]), 0)
    ImageDraw.Draw(g).text((-bb[0], -bb[1]), txt, font=fnt, fill=255)
    if wmm: g = g.resize((int(wmm * mm), int(hmm * mm)), Image.LANCZOS)
    X, Y = kp(cx, cy); ki.paste(255, (int(X - g.width / 2), int(Y - g.height / 2)), g)
for t_, cx, cy, wd in [("1", -15.2, 4.6, 1.9), ("2", 0, 4.6, 3.6), ("3", 15.5, 4.6, 3.5), ("4", -15.6, -10.4, 4.0), ("5", 0, -10.4, 3.6), ("6", 15.5, -10.4, 3.9),
                       ("7", -15.4, -25.2, 3.6), ("8", 0, -25.2, 4.0), ("9", 15.6, -25.2, 3.9), ("#", 15.2, -41.4, 5.2)]:
    put(t_, cx, cy, 5.65 if t_ != "#" else 4.9, 540, wd)
fl = font("Urbanist.ttf", int(2.75 * mm), wght=560)
for t_, cx, cy in [("abc", 0, -.15), ("def", 15.4, -.15), ("ghi", -15.5, -15.1), ("jkl", 0, -15.1), ("mno", 15.8, -15.1), ("pqrs", -16, -30.5), ("tuv", .3, -30.5), ("wxyz", 16, -30.5)]:
    kd.text(kp(cx, cy - .75), t_, font=fl, fill=255, anchor="ms")
kd.text(kp(18.3, 26.4), "Back", font=font("Urbanist.ttf", int(2.5 * mm), wght=560), fill=255, anchor="ms")
lw = int(.42 * mm)
def rr(x0, y0, x1, y1, r, **kw): a, b_ = kp(x0, y0), kp(x1, y1); kd.rounded_rectangle((*a, *b_), r * mm, **kw)
rr(-3.75 + .3 , -38.35, 1.95, -44.0, 0, fill=0)
rr(-1.95, -38.4, 1.95, -44.05, 1.95, outline=255, width=int(.62 * mm))
kd.line([kp(-1.95, -45.0), kp(-1.95, -45.75), kp(1.95, -45.75), kp(1.95, -45.0)], fill=255, width=int(.28 * mm), joint="curve")
sx, sy, R1 = -15.5, -41.6, 2.9
kd.polygon([kp(sx + (R1 if i % 2 == 0 else R1 * .4) * math.sin(i * math.pi / 5), sy + (R1 if i % 2 == 0 else R1 * .4) * math.cos(i * math.pi / 5)) for i in range(10)], fill=255)
kd.polygon([kp(15.3, -44.5), kp(16.0, -45.3), kp(15.55, -45.3), kp(15.55, -45.9), kp(15.05, -45.9), kp(15.05, -45.3), kp(14.6, -45.3)], fill=255)
for x in (-17.45, 17.0): rr(x - 2.75, 36.5, x + 2.75, 36.1, .2, fill=255)
for y in (27.75, 27.2, 26.65): rr(-20.3, y + .16, -17.3, y - .16, .1, fill=255)
for x in (-17.4, 17.0):
    rr(x - 2.8, 19.8, x + 2.8, 15.8, 1.3, outline=255, width=int(.4 * mm)); kd.rectangle((*kp(x - 3, 17.4), *kp(x + 3, 15.6)), fill=0)
a_, b_ = kp(17 - .85, 18.6), kp(17 + .85, 16.9); kd.ellipse((*a_, *b_), outline=255, width=int(.3 * mm)); rr(16.87, 18.15, 17.13, 17.35, .05, fill=255)
save("keys.webp", ki.resize((48 * K, 91 * K), Image.LANCZOS).convert("RGB"))

# logos from the board: Heineken + star + dates, and Bodega
bd = rd(REF / "board.png")
def logo(x0, y0, x1, y1, s=8):
    a = bd[y0:y1, x0:x1]; a = cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); a = cv2.GaussianBlur(a, (0, 0), 2.4)
    return smooth(215 - a.min(axis=2), 45, 95)
hk, bo = logo(888, 62, 1027, 136), logo(1070, 102, 1162, 144)
def fit(mask, w): return cv2.resize(mask, (w, round(mask.shape[0] * w / mask.shape[1])), interpolation=cv2.INTER_AREA)
P = np.zeros((560, 640), np.float32); a, b2 = fit(hk, 600), fit(bo, 350)
P[0:a.shape[0], 20:620] = a; y = a.shape[0] + 40; P[y:y + b2.shape[0], 145:495] = b2
d = Image.fromarray((P * 255).astype(np.uint8)); dr = ImageDraw.Draw(d)
bc = font("BarlowCond.ttf", 34)
for box, t_, at in [((160, 130, 250, 182), "EST.", (222, 158)), ((388, 130, 480, 182), "1873", (424, 158))]: dr.rectangle(box, fill=0); dr.text(at, t_, font=bc, fill=255, anchor="mm")
dr.rectangle((580, 190, 640, 232), fill=0); dr.ellipse((592, 196, 622, 226), outline=255, width=3); dr.text((607, 211), "R", font=font("BarlowCond.ttf", 22), fill=255, anchor="mm")
x = 150
for w in (14, 14, 40, 14, 14, 44, 44, 44, 14):  # "HEINEKEN-ish" morse line between the two names
    dr.rounded_rectangle((x, a.shape[0] + 10, x + w, a.shape[0] + 24), 7, fill=255); x += w + 12
save("print-inside.webp", d.convert("RGB"))

# SOCIAL SCALE sticker, 12.8 x 9.8 mm: redrawn over the macro photo (ref/m6.png), same layout
t = Image.new("L", (1024, 800), 0); d = ImageDraw.Draw(t)
d.text((500, 70), "SOCIAL SCALE", font=font("BarlowCond.ttf", 84), fill=255, anchor="mm")
v = Image.new("L", (440, 80), 0); ImageDraw.Draw(v).text((220, 40), "BODEGA", font=font("Archivo.ttf", 78, wght=800, wdth=112), fill=255, anchor="mm"); v = v.rotate(90, expand=True); t.paste(v, (36, 150))
gx, gy, cw, ch = 160, 158, 109, 108
for i in range(8): d.line([(gx + i * cw, gy), (gx + i * cw, gy + 4 * ch)], fill=255, width=7)
for i in range(5): d.line([(gx - 3, gy + i * ch), (gx + 7 * cw + 3, gy + i * ch)], fill=255, width=7)
from scipy.interpolate import PchipInterpolator, CubicSpline
for pts in ([(0, 4), (1, 2.6), (2, 1.75), (3, 2.05), (4, 2.95), (5, 3.4), (6, 2.5), (7, .6)], [(0, 3.6), (1, 2.9), (2, 2.7), (3, 2.95), (4, 2.7), (5, 1.4), (6, .3), (7, .15)]):
    cs = CubicSpline(*zip(*pts)); d.line([(gx + x * cw, gy + float(cs(x)) * ch) for x in np.linspace(0, 7, 160)], fill=255, width=8, joint="curve")
hw = hk[int(hk.shape[0] * .60):, :]; hw = hw[:, : int(hw.shape[1] * .952)].copy(); hw[: int(hw.shape[0] * .2), int(hw.shape[1] * .93):] = 0; hw = cv2.resize(hw, (600, int(hw.shape[0] * 600 / hw.shape[1])), interpolation=cv2.INTER_AREA)
hi = Image.fromarray((hw * 255).astype(np.uint8)); t.paste(hi, (150, 640))
d.polygon([(860 + (62 if i % 2 == 0 else 25) * math.sin(i * math.pi / 5), 700 - (62 if i % 2 == 0 else 25) * math.cos(i * math.pi / 5)) for i in range(10)], fill=255)
save("sticker.webp", t.convert("RGB"))

# battery label, from the film's back view (t = 11.35 s): red = white print, green = dark dots
f = rd(REF / "hi/x11.35.png")
q = [(820 + x / 4, 390 + y / 4) for x, y in [(98, 103), (1140, 97), (1128, 1500), (84, 1500)]]
W, H = 1024, 1400
l = warp(f, q, [(0, 0), (W, 0), (W, H), (0, H)], (W, H)); g = l.mean(axis=2)
g = cv2.GaussianBlur(g, (0, 0), 1.6)
white = smooth(g, 196, 214); dark = smooth(150 - g, 0, 45); dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
white[:, : int(W * .2)] = 0; white[:, int(W * .885):] = 0; dark[:, :int(W*.2)] = 0; dark[:14] = 0; dark[-14:] = 0
bx = lambda x, y: (int((x - 98) * W / 1042), int((y - 100) * .998)); (x0, y0), (x1, y1) = bx(727, 681), bx(786, 1443); white[y0:y1, x0:x1] = 1; dark[y0:y1, x0:x1] = 0
im = Image.fromarray((white * 255).astype(np.uint8)); dk = Image.fromarray((dark * 255).astype(np.uint8))
def vtext(txt, fnt, cx, y0, length, height, target=im, shear=0):  # text that reads top to bottom
    bb = fnt.getbbox(txt); t = Image.new("L", (bb[2] - bb[0] + 40, bb[3] - bb[1]), 0)
    ImageDraw.Draw(t).text((-bb[0] + 20, -bb[1]), txt, font=fnt, fill=255)
    if shear: t = t.transform(t.size, Image.AFFINE, (1, shear, -shear * t.height / 2, 0, 1, 0), Image.BICUBIC)
    t = t.crop(t.getbbox()).resize((length, height), Image.LANCZOS).rotate(-90, expand=True)
    x = int(cx - t.width / 2); target.paste(0, (x - 6, y0 - 6, x + t.width + 6, y0 + length + 6)); target.paste(t, (x, y0)); return x, y0, t.width
sc = W / 1042
krona = font("Krona.ttf", 200); arch = font("Archivo.ttf", 200, wght=900, wdth=110)
px = lambda v: int((v - 98) * sc)
vtext("GLOBAL TALK", krona, px(838), int((680 - 100) * .998), int(765), int(64))
vtext("BODEGA", arch, px(380), 962, 385, 48, shear=.2)
save("battery.webp", np.dstack([np.asarray(im), np.asarray(dk), np.zeros((H, W), np.uint8)]), 92)

# side prints
def line(name, txt, h=72):
    fnt = font("Bitter.ttf", 60, wght=600); w = int(fnt.getlength(txt)) + 16
    t = Image.new("L", (w, h + 12), 0); ImageDraw.Draw(t).text((8, 2), txt, font=fnt, fill=255); save(name, t.convert("RGB"))
line("side-left.webp", "Bodega & Heineken - The Boring Phone Edition of 5000")
line("side-right.webp", "12 Oz Please Enjoy Socially")

# circuit boards: solder mask, copper, pads, parts legend. 24 px per mm
def pcb(name, wmm, hmm, seed, tone):
    rnd = random.Random(seed); s = 20; w, h = int(wmm * s), int(hmm * s)
    im = Image.new("RGB", (w, h), tone); d = ImageDraw.Draw(im, "RGBA")
    lite, deep = (120, 235, 175, 60), (0, 60, 35, 80)
    for _ in range(26):  # copper pours
        x, y = rnd.randrange(w), rnd.randrange(h); a, b = rnd.randrange(60, 260), rnd.randrange(50, 220)
        d.rounded_rectangle((x, y, x + a, y + b), 10, fill=rnd.choice([(255, 255, 255, 14), (0, 40, 20, 26)]))
    for _ in range(int(wmm * hmm / 16)):  # bundles of traces with 45 degree bends
        x, y = rnd.randrange(w), rnd.randrange(h); n = rnd.randrange(1, 6); dx, dy = rnd.choice([(1, 0), (0, 1), (-1, 0), (0, -1)])
        L1, L2, L3 = rnd.randrange(30, 160), rnd.randrange(15, 70), rnd.randrange(30, 160); t = rnd.choice([-1, 1]); col = rnd.choice([lite, deep, lite])
        for i in range(n):
            ox, oy = x + abs(dy) * i * 7, y + abs(dx) * i * 7
            p1 = (ox + dx * L1, oy + dy * L1); p2 = (p1[0] + dx * L2 + (t * L2 if dy else 0), p1[1] + dy * L2 + (t * L2 if dx else 0)); p3 = (p2[0] + dx * L3, p2[1] + dy * L3)
            d.line([(ox, oy), p1, p2, p3], fill=col, width=3)
    for _ in range(int(wmm * hmm / 7)):  # vias
        x, y = rnd.randrange(w), rnd.randrange(h); d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(165, 225, 185, 150)); d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(10, 70, 45, 255))
    for _ in range(int(wmm * hmm / 55)):  # small parts: ceramic capacitors, resistors, chips
        x, y = rnd.randrange(w), rnd.randrange(h); a, b = rnd.choice([(20, 11), (11, 20), (26, 14)]); body = rnd.choice([(150, 122, 92, 255), (38, 40, 42, 255), (196, 178, 150, 255)])
        d.rectangle((x + 1, y + 2, x + a + 2, y + b + 3), fill=(0, 40, 20, 90)); d.rectangle((x, y, x + a, y + b), fill=body)
        e = 5
        if a > b: d.rectangle((x, y, x + e, y + b), fill=(214, 214, 208, 255)); d.rectangle((x + a - e, y, x + a, y + b), fill=(214, 214, 208, 255))
        else: d.rectangle((x, y, x + a, y + e), fill=(214, 214, 208, 255)); d.rectangle((x, y + b - e, x + a, y + b), fill=(214, 214, 208, 255))
    fnt = font("ShareTech.ttf", 15)
    for _ in range(int(wmm * hmm / 90)):
        d.text((rnd.randrange(w), rnd.randrange(h)), rnd.choice("RCLUJQ") + str(rnd.randrange(100, 999)), font=fnt, fill=(225, 245, 230, 170))
    save(name, im, 82)
pcb("pcb-lid.webp", 33, 97, 7, (34, 178, 116)); pcb("pcb-base.webp", 47, 99, 21, (30, 152, 102))

# bottom antenna flex: HEINEKEN & BODEGA SOCIAL ENGINEERING. 24 px per mm, 45 x 13 mm
w, h = 45 * 24, 13 * 24; t = Image.new("RGB", (w, h), (226, 106, 44)); d = ImageDraw.Draw(t, "RGBA"); deep = (150, 55, 15, 200)
fa = font("Archivo.ttf", 46, wght=850, wdth=100); fb = font("Archivo.ttf", 40, wght=600, wdth=100)
d.text((330, 24), "HEINEKEN", font=fa, fill=deep); d.text((330, 74), "& BODEGA", font=fa, fill=deep)
d.line([(590, 24), (640, 74), (590, 124)], fill=deep, width=5); d.text((665, 26), "SOCIAL", font=fb, fill=deep); d.text((665, 74), "ENGINEERING", font=fb, fill=deep)
d.line([(120, 60), (120, 160), (760, 160), (760, 200), (960, 200), (960, 60)], fill=(140, 60, 20, 170), width=7)
for i in range(16): d.rectangle((250 + i * 32, 186, 268 + i * 32, 198), fill=(120, 50, 20, 170))
d.rounded_rectangle((60, 220, 700, 286), 10, outline=(255, 170, 90, 150), width=5)
save("flex-bottom.webp", t)
