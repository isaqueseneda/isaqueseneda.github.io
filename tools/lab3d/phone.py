"""Dev only: the clips for phones, made from the WebM files. Run it after encode.mjs.   python3 phone.py [file…]     e.g. fridge-card
Phones do not use <video>: iPhones load nothing of a video until it plays, refuse to play it in Low Power Mode, and allow only a few at once.
src/film.js decodes these files itself. One file = H.264 with the colour on top and the transparency (as grey) below, packed as:
  4 bytes: length of the header; the header (JSON: codec, avcC, w, h, fps, sizes and key pictures of all frames); then the frames one after another."""
import base64, json, os, struct, subprocess as sp, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__)); out = here + "/../../images/3d/clips/"; os.makedirs(out + "phone", exist_ok=True)
FPS, START = 30, 1.8
def boxes(b, a, z):
    while a < z:
        n, t = struct.unpack(">I4s", b[a:a + 8]); h = 8
        if n == 1: n = struct.unpack(">Q", b[a + 8:a + 16])[0]; h = 16
        yield t.decode("latin1"), a + h, a + n; a += n
def find(b, path, a=0, z=None):
    for t, x, y in boxes(b, a, z or len(b)):
        if t == path[0]: return (x, y) if len(path) == 1 else find(b, path[1:], x, y)
def pack(f):
    H = 720 if "-hero" in f else 540
    name = os.path.basename(f)[:-5]; secs = float(sp.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f])); end = secs - 1.8; m = tempfile.mktemp(suffix=".mp4")
    # key pictures where the player jumps to: start and end of the loop, and often while opening and closing
    keys = ",".join(f"{t / FPS:.4f}" for t in range(round(secs * FPS)) if t % 9 == 0 and (t < START * FPS or t >= end * FPS) or t in (round(START * FPS), round(end * FPS)))
    end_ = ["-c:v", "libx264", "-profile:v", "high", "-level", "4.0", "-preset", "veryslow", "-bf", "0", "-refs", "2", "-crf", os.environ.get("CRF", "28"), "-g", "300", "-sc_threshold", "0", "-force_key_frames", keys, "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", "-an", m]
    import runon; on = name.split("-")[0] in runon.NAMES
    if on:
        import numpy as np; w0, h0 = map(int, sp.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", f]).decode().strip().split(",")[:2]); W1 = round(w0 * H / h0 / 16) * 16; raw = sp.run(["ffmpeg", "-v", "error", "-c:v", "libvpx-vp9", "-i", f, "-vf", f"fps={FPS},scale={W1}:{H}:flags=area:in_color_matrix=bt709:in_range=tv,format=rgba", "-f", "rawvideo", "-"], stdout=sp.PIPE, check=True).stdout
        runon.encode(np.frombuffer(raw, np.uint8).reshape(-1, H, W1, 4), W1, H, end_)
    else: sp.check_call(["ffmpeg", "-v", "error", "-y", "-c:v", "libvpx-vp9", "-i", f, "-filter_complex", f"fps={FPS},scale=-16:{H}:flags=area:in_color_matrix=bt709:in_range=tv,format=gbrap,premultiply=inplace=1,split[a][b];[b]alphaextract,format=gray,format=gbrp[k];[a]format=gbrp[c];[c][k]vstack,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", *end_])
    b = open(m, "rb").read(); os.remove(m); stbl = find(b, ["moov", "trak", "mdia", "minf", "stbl"]); at = lambda t: find(b, [t], *stbl)
    x, y = at("stsd"); e = x + 8 + 8 + 78; avcc = next(b[p:q] for t, p, q in boxes(b, e, y) if t == "avcC")
    x, _ = at("stsz"); n = struct.unpack(">I", b[x + 8:x + 12])[0]; sizes = list(struct.unpack(f">{n}I", b[x + 12:x + 12 + 4 * n]))
    x, _ = at("stss"); k = struct.unpack(">I", b[x + 4:x + 8])[0]; key = [i - 1 for i in struct.unpack(f">{k}I", b[x + 8:x + 8 + 4 * k])]
    x, y = find(b, ["mdat"]); data = b[y - sum(sizes):y]  # one track: the frames lie one after another
    W = struct.unpack(">H", b[at("stsd")[0] + 16 + 24:][:2])[0]
    head = json.dumps({"codec": "avc1." + avcc[1:4].hex(), "avcc": base64.b64encode(avcc).decode(), "w": W, "h": H, "fps": FPS, "sizes": sizes, "keys": key, **({"on": 1} if on else {})}, separators=(",", ":")).encode()
    open(f"{out}phone/{name}.bin", "wb").write(struct.pack("<I", len(head)) + head + data); print(name, W, H, n, "frames", len(key), "keys", round((len(head) + len(data)) / 1024), "KB", flush=True)
if __name__ == "__main__":
    want = [f"{out}light/{f}" for f in os.listdir(out + "light") if f.endswith(".webm")] + [out + f for f in os.listdir(out) if f.endswith("-hero.webm")]
    for f in sorted(want):
        if len(sys.argv) < 2 or os.path.basename(f)[:-5] in sys.argv[1:]: pack(f)
