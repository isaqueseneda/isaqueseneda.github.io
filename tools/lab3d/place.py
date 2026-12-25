"""Dev only: puts the path traced frames made for s-a.website (tools/thumbs3d there) on this site, without their backdrop.
python3 place.py <folder with the frames>      then   LAB_WORK=<folder>/work/ node encode.mjs name-card …   and   python3 phone.py
Every object rests exactly where the old picture had it: the new resting picture gets the old one's shape, with the object at the same place and height in it."""
import json, os, subprocess as sp, sys
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); R = here + "/../../images/3d/"; W = sys.argv[1].rstrip("/") + "/"; os.makedirs(W + "work", exist_ok=True); only = sys.argv[2:]
# what the old resting pictures were like: size, and the object's box in them
WAS = {"boringphone": ((826, 600), (152, 34, 694, 569)), "ourice": ((240, 511), (9, 10, 231, 502)), "barbadge": ((432, 432), (61, 11, 370, 407))}
JOBS = [("boringphone", "boringphone-b", False), ("ourice", "ourice-c", False), ("barbadge", "barbadge-b", False), ("barbadge", "barbadge-dark-b", True), ("pringheels", "pringheels@isa-a", False), ("pringheels", "pringheels@isa-dark-a", True)]
for name, folder, dark in JOBS:
    if only and folder not in only: continue
    src = W + "frames/" + folder + "/"; im = Image.open(src + "0000.png").convert("RGBA"); w, h = im.size; label = name + ("-dark" if dark else "")
    if name == "pringheels": bh = .51 * h; bw = bh * 398 / 400; cx, cy = w / 2, h / 2 # framed for this site already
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
