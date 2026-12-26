"""Dev only: for pale, see-through objects on a pale page (ShieldFont). Normally colour and transparency both end at the edge of the object, and compressed separately they no longer
agree there: dark specks along the edge. Here the colour runs on past the edge, so only the transparency has one. Files made this way say "on": 1 in their header (film.js, twist.js)."""
import cv2, numpy as np, subprocess as sp
from concurrent.futures import ThreadPoolExecutor
NAMES = ("shieldfont",)
def picture(im): # RGBA in, colour above transparency out
    a = im[..., 3:].astype(np.float32) / 255; c = im[..., :3].astype(np.float32) * a; lv = [(c, a)]
    while min(lv[-1][0].shape[:2]) > 4:
        q, k = lv[-1]; s = (max(1, q.shape[1] // 2), max(1, q.shape[0] // 2)); lv.append((cv2.resize(q, s, interpolation=cv2.INTER_AREA), cv2.resize(k, s, interpolation=cv2.INTER_AREA)[..., None]))
    out = lv[-1][0] / np.maximum(lv[-1][1], 1e-4)
    for q, k in lv[-2::-1]: up = cv2.resize(out, (q.shape[1], q.shape[0]), interpolation=cv2.INTER_LINEAR); m = np.minimum(1, k * 4); out = np.where(k > .02, q / np.maximum(k, 1e-4) * m + up * (1 - m), up)
    return np.vstack([np.clip(out, 0, 255).round().astype(np.uint8), np.repeat(im[..., 3:], 3, 2)])
def encode(frames, w, h, args): # frames: RGBA arrays; args: ffmpeg's, from -c:v on
    p = sp.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{2 * h}", "-r", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", *args], stdin=sp.PIPE)
    frames = iter(frames)
    with ThreadPoolExecutor(4) as pool:
        while part := [f for _, f in zip(range(12), frames)]:
            for q in pool.map(picture, part): p.stdin.write(q.tobytes())
    p.stdin.close(); assert p.wait() == 0
