"""Dev only: the homepage clip (card, and MacBook's tall one) and the About thumbnail from the frames of the project page. Both show the same object through the same camera,
only zoomed and shifted; how much is read from the two dumps of tools/thumbs3d (render.mjs dump name@hero, name@isa).
python3 cards.py <folder with dump/> <folder with frames/ and work/> name…      e.g. fridge macbook macbook-dark fontsheet"""
import json, os, subprocess as sp, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D, W, names = sys.argv[1].rstrip("/") + "/dump/", sys.argv[2].rstrip("/") + "/", sys.argv[3:]; SITE = {"fontsheet": "shieldfont"}; STILL = {"fridge": "heineken-fridge", "macbook": "macbook-megatable", "mysig": "iphone-mysig", "fitting": "erasmus-fitting", "fontsheet": "shieldfont"} # names on the site
R = os.path.dirname(os.path.abspath(__file__)) + "/../../images/3d/"
def frames(n): return json.load(open(f"{D}{n}/meta.json"))
def points(n, M): # some points of every shape, as they are in the first frame
    raw = np.memmap(f"{D}{n}/data.bin", dtype=np.uint8, mode="r"); out = {}
    for fr in M["frames"]:
        for e in fr["set"]:
            if "pos" in e and e["id"] not in out: a, k = e["pos"]; v = np.frombuffer(raw[a:a + 4 * k].tobytes(), np.float32).reshape(-1, 3); out[e["id"]] = np.c_[v[::max(1, len(v) // 60)], np.ones(len(v[::max(1, len(v) // 60)]))]
    return out
def seen(M, i, P): # where they are in the picture: half heights from the middle, y down
    fr = M["frames"][i]; V = np.linalg.inv(np.array(fr["cam"]).reshape(4, 4)); q = np.concatenate([P[e["id"]] @ np.array(e["m"]).reshape(4, 4) @ V for e in fr["set"] if e["id"] in P]); p = fr["proj"]
    return np.c_[(p[0] * q[:, 0] / -q[:, 2] - p[8]) * M["w"] / M["h"], -(p[5] * q[:, 1] / -q[:, 2] - p[9])]
def zoom(A, B, i, P): # B = scale * A + (x, y)
    a, b = A["frames"][i], B["frames"][i]
    if max(abs(p - q) for p, q in zip(a["cam"], b["cam"])) < 1e-4: s = b["proj"][5] / a["proj"][5]; return s, s * a["proj"][8] * A["w"] / A["h"] - b["proj"][8] * B["w"] / B["h"], b["proj"][9] - s * a["proj"][9]
    u, v = seen(A, i, P), seen(B, i, P); k = (np.abs(v[:, 1]) < 1.1) & (np.abs(v[:, 0]) < 1.1 * B["w"] / B["h"]); u, v = (u[k], v[k]) if k.sum() > 20 else (u, v); mu, mv = u.mean(0), v.mean(0); s = float(((u - mu) * (v - mv)).sum() / ((u - mu) ** 2).sum()); return s, *map(float, mv - s * mu) # the camera stands a little elsewhere: the best fit
def still(im, k, x, y, h, old, to): # the resting picture: cut out around the middle, with the shape and size of the old one: they load first, so they stay small
    ow, oh = Image.open(old).size; bh = h * k; bw = bh * ow / oh; W_, H_ = im.size; z = 1; out = im.convert("RGBa").resize((round(ow * z), round(oh * z)), Image.LANCZOS, box=(W_ / 2 + x - bw / 2, H_ / 2 + y - bh / 2, W_ / 2 + x + bw / 2, H_ / 2 + y + bh / 2)).convert("RGBA")
    edge = max(max(out.getchannel("A").crop(b).getextrema()) for b in ((0, 0, out.width, 1), (0, out.height - 1, out.width, out.height), (0, 0, 1, out.height), (out.width - 1, 0, out.width, out.height))); out.save(to, quality=86, alpha_quality=70, method=6); print("   still", os.path.basename(to), out.size, round(os.path.getsize(to) / 1024), "KB", "" if edge < 20 else f"TOUCHES THE EDGE ({edge})")
for full in names:
    name = full.replace("-dark", ""); dark = full.endswith("-dark"); end = "-dark" if dark else ""; pick = lambda t: next(p for p in (f"{name}@{t}{end}", f"{name}@{t}") if os.path.exists(f"{D}{p}/meta.json")); src = f"{W}frames/{name}@hero{end}-a/"; A = frames(pick("hero")); P = points(pick("hero"), A); label = SITE.get(name, name) + end
    clips = json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/src/clips.json"))[SITE.get(name, name)]; big = Image.open(f"{W}hstill/{name}@hero{end}.png"); hh = big.height; B = frames(pick("isa")); z, x, y = zoom(A, B, 0, P)
    still(big, clips["hero"]["k"], 0, (clips["hero"]["cy"] - .5) * hh, hh, *[f"{R}hero/{STILL.get(name, name)}{end}-still.webp"] * 2); still(big, clips["card"]["k"] / z, -x / z * hh / 2, ((clips["card"]["cy"] - .5) * hh - y * hh / 2) / z, hh, *[f"{R}{STILL.get(name, name)}{end}-still.webp"] * 2)
    if "STILLS" in os.environ: continue
    n = len(A["frames"]); fw, fh = Image.open(src + "0000.png").size; sp.check_call(["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", src + "%04d.png", "-vf", f"format=gbrap,pad={fw}:{fh}:0:0:color=black@0,premultiply=inplace=1,format=bgra", "-c:v", "ffv1", "-g", "1", f"{W}work/{label}-hero.mkv"])
    json.dump({"name": SITE.get(name, name), "kind": "hero", "dark": dark, "loop": clips["hero"]["loop"], "w": fw, "h": fh, "k": clips["hero"]["k"], "cy": clips["hero"]["cy"], "frames": n}, open(f"{W}work/{label}-hero.json", "w")); print(label, "hero", fw, fh, n, "frames", flush=True)
    full = f"{W}frames/{name}@full{end}-a/" # the same frames in a taller picture, where the project page cuts the object off at the bottom (MacBook): the smaller clips show that part
    if os.path.isdir(full):
        src = full; q = Image.open(src + "0000.png").size; q = q[1] / q[0] * A["w"] / A["h"]; A["h"] *= q
        for fr in A["frames"]: fr["proj"][5] /= q; fr["proj"][9] = fr["proj"][9] / q - (1 - 1 / q)
    for tag, kind, tall in (("isa", "card", 800), ("isa", "mini", 240), ("tall", "tall", 800)):
        if tag == "tall" and name != "macbook": continue
        B = frames(pick(tag)); H = tall; w = 2 * round(B["w"] / B["h"] * H / 2); n = len(B["frames"]); hs = Image.open(src + "0000.png").size
        def one(i):
            s, x, y = zoom(A, B, i, P)
            im = Image.open(f"{src}{i:04d}.png").convert("RGBa"); k = s * H / hs[1] # card pixel = k * page pixel; colours are multiplied by the transparency while scaling
            box = [(0 - (w / 2 + x * H / 2)) / k + hs[0] / 2, (0 - (H / 2 + y * H / 2)) / k + hs[1] / 2, (w - (w / 2 + x * H / 2)) / k + hs[0] / 2, (H - (H / 2 + y * H / 2)) / k + hs[1] / 2]
            pad = [max(0, -int(box[0]) + 2), max(0, -int(box[1]) + 2), max(0, int(box[2]) - hs[0] + 2), max(0, int(box[3]) - hs[1] + 2)]
            if any(pad): big = Image.new("RGBa", (hs[0] + pad[0] + pad[2], hs[1] + pad[1] + pad[3])); big.paste(im, (pad[0], pad[1])); im = big; box = [box[0] + pad[0], box[1] + pad[1], box[2] + pad[0], box[3] + pad[1]]
            return im.resize((w, H), Image.LANCZOS, box=tuple(box)).tobytes()
        ff = sp.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{H}", "-r", "30", "-i", "-", "-vf", "format=bgra", "-c:v", "ffv1", "-g", "1", f"{W}work/{label}-{kind}.mkv"], stdin=sp.PIPE)
        with ThreadPoolExecutor(4) as pool:
            for i in range(0, n, 16):
                for q in pool.map(one, range(i, min(n, i + 16))): ff.stdin.write(q)
        ff.stdin.close(); assert ff.wait() == 0
        old = json.load(open(os.path.dirname(os.path.abspath(__file__)) + "/src/clips.json"))[SITE.get(name, name)]["card" if kind == "mini" else kind]
        json.dump({"name": SITE.get(name, name), "kind": kind, "dark": dark, "loop": old["loop"], "w": w, "h": H, "k": old["k"], "cy": old["cy"], "frames": n}, open(f"{W}work/{label}-{kind}.json", "w")); print(label, kind, w, H, n, "frames", flush=True)
