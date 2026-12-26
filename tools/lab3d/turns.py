"""Dev only: the pictures of an object from all sides (tools/thumbs3d/blender/turn.py on s-a.website) packed for the 3D mode of its project page.
python3 turns.py <work folder>/ [name…]     reads frames/<folder>-turn/<tilt>/0000.png… and writes images/3d/turn/<label>_<tilt>.bin and src/turns.json
One file = one tilt, all the way round. Same format as the clips for phones (see phone.py): colour on top, transparency below, a key picture every GOP frames."""
import base64, json, os, struct, subprocess as sp, sys, tempfile, hashlib, numpy as np
from PIL import Image
from phone import find, boxes
import cv2, runon
here = os.path.dirname(os.path.abspath(__file__)); out = here + "/../../images/3d/turn/"; os.makedirs(out + "light", exist_ok=True); W = sys.argv[1].rstrip("/") + "/"; only = sys.argv[2:]; GOP = 6; MAN = here + "/src/turns.json"
JOBS = [("boringphone", "boringphone@hero-b", "boringphone-b", ""), ("pringheels", "pringheels@hero-a", "pringheels@isa-a", ""), ("ourice", "ourice@hero-c", "ourice-c", ""), ("barbadge", "barbadge@hero-b", "barbadge-b", ""), ("pringheels", "pringheels@hero-dark-a", None, "Dark"), ("barbadge", "barbadge@hero-dark-b", None, "Dark"), ("boringphone", "boringphone@hero-dark-b", None, "Dark"), ("ourice", "ourice@hero-dark-c", None, "Dark"),
    ("fridge", "fridge@hero-a", None, ""), ("winepopper", "winepopper@hero-a", None, ""), ("mysig", "mysig@hero-a", None, ""), ("fitting", "fitting@hero-a", None, ""), ("shieldfont", "fontsheet@hero-a", None, ""), ("shieldfont", "fontsheet@hero-dark-a", None, "Dark"), ("macbook", "macbook@hero-a", None, ""), ("macbook", "macbook@hero-dark-a", None, "Dark")]
STILL = {"fridge": "heineken-fridge", "macbook": "macbook-megatable", "mysig": "iphone-mysig", "fitting": "erasmus-fitting"} # the resting pictures have older names
man = json.load(open(MAN)) if os.path.exists(MAN) else {}
LIGHT = 432 # height of the light version: shown while turning on computers that cannot keep up (twist.js)
CRF = {"shieldfont": "27", "shieldfontDark": "27"} # fine text on see-through sheets costs a lot; it stays sharp at this
def pack(src, to, n, tall=0, crf="25", on=False):
    m = tempfile.mktemp(suffix=".mp4"); end = ["-c:v", "libx264", "-profile:v", "high", "-preset", "slower", "-bf", "0", "-refs", "2", "-crf", os.environ.get("CRF", crf), "-g", str(GOP), "-keyint_min", str(GOP), "-sc_threshold", "0", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-an", m]
    if on:
        ims = [Image.open(f"{src}/{i:04d}.png").convert("RGBA") for i in (0,)]; w, h = ims[0].size; W2, H2 = (round(w * tall / h / 16) * 16, tall) if tall else (w, h)
        def each():
            for i in range(n): a = np.asarray(Image.open(f"{src}/{i:04d}.png").convert("RGBa").resize((W2, H2), Image.BOX if tall else Image.NEAREST).convert("RGBA")); yield a
        runon.encode(each(), W2, H2, end)
    else: sp.check_call(["ffmpeg", "-v", "error", "-y", "-framerate", "30", "-i", src + "/%04d.png", "-filter_complex", "format=gbrap,premultiply=inplace=1," + (f"scale=-16:{tall}:flags=area,format=gbrap," if tall else "") + "split[a][b];[b]alphaextract,format=gray,format=gbrp[k];[a]format=gbrp[c];[c][k]vstack,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", *end])
    b = open(m, "rb").read(); os.remove(m); stbl = find(b, ["moov", "trak", "mdia", "minf", "stbl"]); at = lambda t: find(b, [t], *stbl); x, y = at("stsd"); avcc = next(b[p:q] for t, p, q in boxes(b, x + 94, y) if t == "avcC")
    x, _ = at("stsz"); k = struct.unpack(">I", b[x + 8:x + 12])[0]; sizes = list(struct.unpack(f">{k}I", b[x + 12:x + 12 + 4 * k])); assert k == n, (k, n); x, y = find(b, ["mdat"]); data = b[y - sum(sizes):y]; w, h = struct.unpack(">HH", b[at("stsd")[0] + 40:][:4])
    head = json.dumps({"codec": "avc1." + avcc[1:4].hex(), "avcc": base64.b64encode(avcc).decode(), "w": w, "h": h // 2, "gop": GOP, "sizes": sizes, **({"on": 1} if on else {})}, separators=(",", ":")).encode(); blob = struct.pack("<I", len(head)) + head + data; open(to, "wb").write(blob); return hashlib.md5(blob).hexdigest()[:8], len(blob)
def lay(turn, clip, guess): # how the first picture of the turn lies over the clip, found by moving it until they match: scale, x, y (1 = half the height, y down)
    import cv2
    def grey(im, H=240): a = np.asarray(im.convert("RGBA")).astype(np.float32) / 255; g = a[..., :3].mean(2) * a[..., 3] + .5 * a[..., 3]; u = H / g.shape[0]; return cv2.resize(g, None, fx=u, fy=u, interpolation=cv2.INTER_AREA)
    A, B = grey(turn), grey(clip); hb, wb = B.shape; ha, wa = A.shape
    def err(p): s, dx, dy = p; M = np.float32([[s, 0, wb / 2 + dx * 120 - s * wa / 2], [0, s, 120 + dy * 120 - s * 120]]); return float(((cv2.warpAffine(A, M, (wb, hb), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR) - B) ** 2).mean())
    g, x, y = guess; p = min((err(q), q) for q in ([g * k, x * k + a, y * k + b] for k in np.arange(.6, 1.61, .05) for a in np.arange(-.24, .25, .06) for b in np.arange(-.6, .61, .06)))[1]; d = .04
    while d > 3e-4:
        c = min((err(q), q) for q in [[p[0] + a * d, p[1] + b * d, p[2] + e * d] for a in (-1, 0, 1) for b in (-1, 0, 1) for e in (-1, 0, 1)])[1]
        if c == p: d /= 2
        p = c
    print("   over the clip:", [round(float(q), 3) for q in p], "expected about", [round(q, 3) for q in guess], "difference", round(err(p), 5)); return [round(float(q), 4) for q in p]
def moment(f, t): m = tempfile.mktemp(suffix=".png"); sp.check_call(["ffmpeg", "-v", "error", "-y", "-c:v", "libvpx-vp9", "-ss", f"{t:.4f}", "-i", f, "-frames:v", "1", "-pix_fmt", "rgba", m]); im = Image.open(m).convert("RGBA"); im.load(); os.remove(m); return im
for name, folder, card, dark in JOBS:
    if only and name + dark not in only: continue
    for pose in ("turn", "rest"):
        d = f"{W}frames/{folder}-{pose}/"
        if not os.path.exists(d + "turn.json"): continue
        T = json.load(open(d + "turn.json")); top = man.setdefault(name, {}); e = top if pose == "turn" else top.setdefault("rest", {}); rows = {}; f = T["frame"]; old = e.get("rows" + dark, {})
        for t in sorted(T["tilts"], key=abs):
            n = T["steps"] if not t else T["steps"] // 2; p = f"{d}{t:g}"; have = sorted(q for q in os.listdir(p) if q[:4].isdigit() and q.endswith(".png")) if os.path.isdir(p) else []
            if len(have) < n: continue
            file = f"{name}{'-dark' if dark else ''}{'-rest' if pose == 'rest' else ''}_{t:g}"
            if "l" in old.get(f"{t:g}", {}) and os.path.exists(out + file + ".bin") and os.path.getmtime(out + file + ".bin") > max(os.path.getmtime(f"{p}/{q}") for q in have): rows[f"{t:g}"] = old[f"{t:g}"]; continue # packed already
            with tempfile.TemporaryDirectory() as tmp:
                for i, q in enumerate(have): os.symlink(f"{p}/{q}", f"{tmp}/{i:04d}.png")
                v, size = pack(tmp, f"{out}{file}.bin", n, 0, CRF.get(name + dark, CRF.get(name, "25")), name in runon.NAMES); lv, small = pack(tmp, f"{out}light/{file}.bin", n, LIGHT, CRF.get(name + dark, CRF.get(name, "25")), name in runon.NAMES)
            rows[f"{t:g}"] = {"file": file, "v": v, "n": n, "l": lv}; print(file, T["w"], T["h"], n, "pictures", round(size / 1024), "KB, light", round(small / 1024), "KB", flush=True)
        if "0" not in rows: continue
        e["rows" + dark] = rows
        if dark: assert (e["w"], e["h"]) == (T["w"], T["h"]), (e, T); continue
        e.update(w=T["w"], h=T["h"]); z = T["zoom"]; guess = [1 / z, -T["dx"] / z, T["dy"] / z]; t0 = Image.open(f"{d}0/0000.png"); C = here + "/../../images/3d/"
        if pose == "rest": still = Image.open(f"{C}hero/{STILL.get(name, name)}-still.webp"); h0 = 1 / json.load(open(here + "/src/clips.json"))[name]["hero"]["k"]; e["still"] = lay(t0, still, [q * h0 for q in guess]); continue # the resting picture is a cut-out of the clip's picture
        e["at"] = round(f / 30, 3); e["hero"] = lay(t0, moment(f"{C}clips/{name}-hero.webm", f / 30 - .01), guess); e["card"] = lay(t0, moment(f"{C}clips/light/{name}-card.webm", f / 30 - .01), e["hero"])
        if os.path.exists(f"{C}clips/light/{name}-tall.webm"): e["tall"] = lay(t0, moment(f"{C}clips/light/{name}-tall.webm", f / 30 - .01), e["card"]) # phones held upright
json.dump(man, open(MAN, "w"), separators=(",", ":"))
