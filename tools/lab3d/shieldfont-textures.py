"""Draws ShieldFont's two panels like the film (videos/shieldfont.mp4 at 0:46 and 0:50), in Playtype's Optik, letter by letter so nothing is swapped.
  python3 shieldfont-textures.py <optik regular font> <optik medium font>     writes images/3d/lab/shieldfont-ink.webp and shieldfont-back.webp"""
import sys, random, os
from PIL import Image, ImageDraw, ImageFont
W, H = 2400, 1920; K = W / 823; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../images/3d/lab/"); SS = 2; w, h, k = W * SS, H * SS, K * SS
probe = ImageFont.truetype(sys.argv[1], 1000); size = 195 * k / sum(probe.getlength(c) for c in "windshield") * 1000
F = ImageFont.truetype(sys.argv[1], round(size)); M = lambda s: ImageFont.truetype(sys.argv[2], round(s * k)); L = lambda s: ImageFont.truetype(sys.argv[1], round(s * k))
wide = lambda t, f=F: sum(f.getlength(c) for c in t)
# words where the film has them (pixels from the panel's left edge); [ ] = boxed
FRONT = [[(41, "The"), (118, "windshield"), (323, "wipers"), (455, "[swept]"), (586, "[across]"), (719, "the")], [(40, "[glass]"), (145, ","), (165, "smearing"), (345, "mud"), (437, "[and]"), (526, "[water]"), (649, "[in]"), (690, "wide")], [(41, "arcs."), (139, "The"), (218, "rain"), (294, "[was]"), (386, "too"), (457, "[loud]"), (546, ".")], [(43, "—"), (107, "We"), (188, "[can't]"), (295, "[cross]"), (416, "[this]"), (490, "."), (522, "—"), (586, "Sam"), (692, "[said]"), (771, ",")], [(41, "leaning"), (194, "[forward]"), (362, "[until]"), (463, "[his]"), (538, "nose"), (652, "[almost]")], [(41, "touched"), (201, "the"), (267, "windshield."), (481, "Neither"), (632, "[of]"), (682, "[them]")], [(42, "[spoke]"), (167, "[after]"), (268, "that."), (366, "The"), (451, "[sound]"), (582, "[of]"), (635, "the"), (711, "rain")], [(42, "[seemed]"), (199, "to"), (246, "[fill]"), (307, "[every]"), (417, "inch"), (504, "[of]"), (557, "the"), (627, "[truck]"), (727, ".")]]
BACK = ["The windshield wipers [*g^r^a^sp] [^tribu*t*e] the", "[oat] , smearing mud [tho] [wh^i^ch] [of] wide", "arcs. The rain [f^ur] too [*m*ad] .", "— We [gent] [pl^aid] [lo] . — Sam [*s*u^i^t] ,", "leaning [onion] [p^i^th] [tea] nose [^d^i^n^ner]", "touched the windshield. Neither [^i^t] [yie*l*d]", "[bloat] [nine] that. The [*f*ig] [^i^t] the rain", "[verge] to [mop] [ske^i^n] inch [at] the [r*o*p*e] ."]
BASE = lambda i: (95 + 57.2 * i) * k
def word(d, x, y, t, ink, box, colours=None):
    boxed = t[0] == "["; t = t.strip("[]"); mark = None; x0 = x
    for c in t:
        if c in "*^": mark = c; continue
        d.text((x, y), c, font=F, fill={"*": (222, 150, 106), "^": (74, 138, 226)}.get(mark, ink) if colours else ink, anchor="ls"); x += F.getlength(c); mark = None
    if boxed: d.rounded_rectangle([x0 - 5.5 * k, y - 38 * k, x + 5.5 * k, y + 16 * k], radius=8 * k, outline=box, width=round(1.5 * k))
    return x
def foot(d, ink):
    y = 549 * k; d.text((42 * k, y), "ShieldFont™", font=M(9.4), fill=ink, anchor="ls"); d.text((278 * k, y + k), "(SF26)", font=M(9.4), fill=ink, anchor="ls"); f = L(12.4); d.text((507 * k, y + 4 * k), "SHIELD", font=f, fill=ink, anchor="ls"); d.text((567 * k, y + 4 * k), "(FONT)", font=f, fill=ink, anchor="ls")
    d.rectangle([553 * k, y - 6 * k, 563 * k, y + 4 * k], outline=ink, width=round(1.2 * k)); [d.line([(553 + a) * k, y + (-6 + b) * k, (553 + c) * k, y + (-6 + e) * k], fill=ink, width=round(1.3 * k)) for a, b, c, e in ((2, 2, 8, 8), (5, 2, 8, 5), (2, 5, 5, 8))]
    d.text((633 * k, y + 4 * k), "(", font=f, fill=ink, anchor="ls"); d.text((655 * k, y + 4 * k), ")", font=f, fill=ink, anchor="ls"); d.ellipse([638 * k, y - 5 * k, 654 * k, y + 4 * k], outline=ink, width=round(1.4 * k)); d.ellipse([643 * k, y - 3.4 * k, 649 * k, y + 2.6 * k], fill=ink); d.line([639 * k, y - 7 * k, 653 * k, y + 6 * k], fill=ink, width=round(1.6 * k)); d.ellipse([667 * k, y - 10 * k, 686 * k, y + 9 * k], outline=ink, width=round(1.1 * k)); d.text((676.5 * k, y - .5 * k), "26", font=M(7), fill=ink, anchor="mm")
    d.text((774 * k, y), "1—2/SF/AI/26", font=M(8), fill=ink, anchor="rs"); d.text((774 * k, y + 7.5 * k), "shieldfont.com", font=M(8), fill=ink, anchor="rs"); y = 598 * k; d.rounded_rectangle([43 * k, y - 8 * k, 56 * k, y + 9 * k], radius=k, outline=ink, width=round(1.1 * k)); [d.line([46 * k, y + v * k, 53 * k, y + v * k], fill=ink, width=round(k)) for v in (-3, 0, 3)]
    d.text((63 * k, y - k), "Regina F. in Novel Writing", font=L(7.6), fill=ink, anchor="ls"); d.text((63 * k, y + 8.5 * k), "Creative breakdown · June 6 - 9:45 pm", font=L(7.6), fill=ink, anchor="ls")
    for i, t in enumerate(("The rise of artificial intelligence that can write like humans has created one of the biggest challenges to copyright.", "Since the start of digital medium, systems are trained on books, essays, articles, scripts, poems, and online writing.")): f = M(8.6); d.text((279 * k, y + (1 + 10 * i) * k), str(i + 1), font=f, fill=ink, anchor="ls"); d.text((294 * k, y + (1 + 10 * i) * k), t, font=f, fill=ink, anchor="ls")
ink = Image.new("L", (w, h), 0); d = ImageDraw.Draw(ink)
for i, row in enumerate(FRONT): [word(d, x * k, BASE(i), t, 255, 235) for x, t in row]
foot(d, 235); ink.resize((W, H), Image.LANCZOS).save(OUT + "shieldfont-ink.webp", quality=82, method=6)
im = Image.new("RGB", (w, h), (0, 0, 0)); d = ImageDraw.Draw(im); light = (226, 226, 222)
for i, row in enumerate(BACK):
    ts = row.split(" "); clean = [t.strip("[]").replace("*", "").replace("^", "") for t in ts]; ws = [wide(c) + (11 * k if t[0] == "[" else 0) for c, t in zip(clean, ts)]; n = sum(t not in ".," for t in ts[1:]); gap = (737 * k - sum(ws)) / n if i not in (2, 7) else 11 * k; x = 41 * k
    for j, (t, a) in enumerate(zip(ts, ws)):
        if j and t not in ".,": x += gap
        word(d, x + (5.5 * k if t[0] == "[" else 0), BASE(i), t, light, (190, 190, 187), True); x += a
foot(d, (205, 205, 200)); rnd = random.Random(26); x = 338
while x < 770: # braille along the top
    for a in range(rnd.choice((1, 2, 2))):
        for r in range(3):
            if rnd.random() < .58: d.ellipse([(x + a * 6.6 - 2.4) * k, (37 + r * 6 - 2.4) * k, (x + a * 6.6 + 2.4) * k, (37 + r * 6 + 2.4) * k], fill=(150, 150, 148))
    x += rnd.choice((15, 15, 15, 24))
for _ in range(330): x, y, n = 806 + rnd.uniform(-7, 7), rnd.uniform(70, 290), rnd.uniform(2, 13); d.line([x * k, y * k, x * k, (y + n) * k], fill=(74, 74, 73), width=round(.6 * k)); rnd.random() < .4 and d.rectangle([(x - 1.2) * k, (y - 1.2) * k, (x + 1.2) * k, (y + 1.2) * k], outline=(88, 88, 86), width=round(.6 * k))
im.resize((W, H), Image.LANCZOS).save(OUT + "shieldfont-back.webp", quality=84, method=6)
