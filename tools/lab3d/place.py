"""Dev only: puts the path traced frames made for s-a.website (tools/thumbs3d there) on this site, without their backdrop.
python3 place.py <folder with the frames>      then   LAB_WORK=<folder>/work/ node encode.mjs name-card …   and   python3 phone.py
Every object rests exactly where the old picture had it: the new resting picture gets the old one's shape, with the object at the same place and height in it."""
import json, os, subprocess as sp, sys
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); R = here + "/../../images/3d/"; W = sys.argv[1].rstrip("/") + "/"; os.makedirs(W + "work", exist_ok=True); only = sys.argv[2:]
# what the old resting pictures were like: size, and the object's box in them
WAS = {"boringphone": ((826, 600), (152, 34, 694, 569)), "ourice": ((240, 511), (9, 10, 231, 502)), "barbadge": ((432, 432), (61, 11, 370, 407))}
JOBS = [("boringphone", "boringphone-b", False), ("ourice", "ourice-c", False), ("boringphone", "boringphone-dark-b", True), ("ourice", "ourice-dark-c", True), ("barbadge", "barbadge-b", False), ("barbadge", "barbadge-dark-b", True), ("pringheels", "pringheels@isa-a", False), ("pringheels", "pringheels@isa-dark-a", True)]
for name, folder, dark in JOBS:
    if only and folder not in only: continue
    src = W + "frames/" + folder + "/"; im = Image.open(src + "0000.png").convert("RGBA"); w, h = im.size; label = name + ("-dark" if dark else "")
    if name == "pringheels": bh = .51 * h; bw = bh * 412 / 400; cx, cy = w / 2, h / 2 # framed for this site already
    else:
        (sw, sh), (l, t, r, b) = WAS[name]; L, T, Q, B = im.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox(); u = (B - T) / (b - t); bw, bh = sw * u, sh * u; cx = (L + Q) / 2 - ((l + r) / 2 - sw / 2) * u; cy = (T + B) / 2 - ((t + b) / 2 - sh / 2) * u
    box = [round(v) for v in (cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2)]; still = Image.new("RGBA", (box[2] - box[0], box[3] - box[1])); still.paste(im, (-box[0], -box[1])); still.save(f"{R}{label}-still.webp", quality=90, method=6)
    side = max(cx, w - cx); W2 = 2 * round(side); pad = round(side - cx) # the player centres a clip on the resting picture
    raw = ["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", src + "%04d.png"]; n = len([f for f in os.listdir(src) if f.endswith(".png")])
    for kind, tall in (("card", h // 2 * 2), ("mini", 240)):
        if kind == "mini" and name == "pringheels": continue
        sp.check_call(raw + ["-vf", f"format=gbrap,pad={W2}:{h // 2 * 2}:{pad}:0:color=black@0,premultiply=inplace=1,scale=-2:{tall}:flags=area,format=bgra", "-c:v", "ffv1", "-g", "1", f"{W}work/{label}-{kind}.mkv"])
        json.dump({"name": name, "kind": kind, "dark": dark, "loop": 4, "w": W2, "h": h, "k": bh / h, "cy": round(cy / h, 4), "frames": n}, open(f"{W}work/{label}-{kind}.json", "w"))
    print(label, "still", still.size, "clip", W2, h, "k", round(bh / h, 3), "cy", round(cy / h, 3), n, "frames", flush=True)

# The project pages: rendered in their own framing (name@hero), 1080 px high, plus one larger picture (hstill/) for the resting picture.
HERO = {"boringphone": ((1376, 1000), (254, 57, 1157, 948)), "ourice": ((451, 960), (17, 18, 435, 941)), "barbadge": ((960, 960), (137, 24, 823, 904)), "pringheels": ((952, 924), None)}
for name, folder, dark in [("ourice", "ourice@hero-c", False), ("barbadge", "barbadge@hero-b", False), ("barbadge", "barbadge@hero-dark-b", True), ("pringheels", "pringheels@hero-a", False), ("pringheels", "pringheels@hero-dark-a", True), ("boringphone", "boringphone@hero-b", False), ("boringphone", "boringphone@hero-dark-b", True), ("ourice", "ourice@hero-dark-c", True)]:
    if only and folder not in only: continue
    label = name + ("-dark" if dark else ""); im = Image.open(f"{W}hstill/{folder[:-2]}.png").convert("RGBA"); w, h = im.size; (sw, sh), box = HERO[name]
    if box is None: bh = .58 * h; cx, cy = w / 2, h / 2
    else: l, t, r, b = box; L, T, Q, B = im.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox(); u = (B - T) / (b - t); bh = sh * u; cx = (L + Q) / 2 - ((l + r) / 2 - sw / 2) * u; cy = (T + B) / 2 - ((t + b) / 2 - sh / 2) * u
    bw = bh * sw / sh
    e = [round(v) for v in (cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2)]; still = Image.new("RGBA", (e[2] - e[0], e[3] - e[1])); still.paste(im, (-e[0], -e[1])); still.resize((sw, sh), Image.LANCZOS).save(f"{R}hero/{label}-still.webp", quality=88, method=6)
    k, my, mx = bh / h, cy / h, cx / w; print(label, "hero still, k", round(k, 3), "middle", round(mx, 3), round(my, 3), flush=True)
    src = W + "frames/" + folder + "/"; n = len([f for f in os.listdir(src) if f.endswith(".png")]) if os.path.isdir(src) else 0
    if n < 229 or "STILL" in os.environ: print("   clip not rendered yet"); continue
    fw, fh = Image.open(src + "0000.png").size; side = max(mx, 1 - mx) * fw; W2 = 2 * round(side); pad = round(side - mx * fw)
    sp.check_call(["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", src + "%04d.png", "-vf", f"format=gbrap,pad={W2}:{fh}:{pad}:0:color=black@0,premultiply=inplace=1,format=bgra", "-c:v", "ffv1", "-g", "1", f"{W}work/{label}-hero.mkv"])
    json.dump({"name": name, "kind": "hero", "dark": dark, "loop": 4, "w": W2, "h": fh, "k": k, "cy": round(my, 4), "frames": n}, open(f"{W}work/{label}-hero.json", "w"))
