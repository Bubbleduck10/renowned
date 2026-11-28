"""Face filter library: small, natural-looking face cam improvements that stack.

    python face_filters.py <video> [--crop W:H:X:Y] --filters redness,smooth,under_eye [--out x.mp4]
    python face_filters.py <video> [--crop ...] --preset beauty|pro [--out x.mp4]
    python face_filters.py <video> [--crop ...] --grid 20 [--out grid.png]   # before + every filter, zoomed on the face

Filters (each takes the frame and a FaceState with the tracked face box + skin mask):
  redness      pull redder-than-normal skin back to the face's own tone (Lab a*)
  smooth       edge-preserving skin smoothing, keeps a little texture
  under_eye    lift dark circles toward the cheek's brightness
  ring_light   soft virtual key light on the face (brighter, slightly warm, falls off)
  eye_pop      sharpen + a touch of contrast across the eyes and brows
  shine        tame oily highlights on forehead/nose
  glow         soft bloom on highlights over the whole frame (dreamy, use lightly)

Presets: beauty = redness+smooth ; pro = redness+smooth+under_eye+shine+ring_light+eye_pop

The face box comes from OpenCV's haar detector every few frames, smoothed over time, and
held when the face turns away (haar only sees frontal faces). Skin is found by colour.
Part of the icy-edits toolkit (keep for the packaged editor later).
"""
import argparse, os, subprocess
import cv2
import numpy as np

_DET = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


class FaceState:
    """Tracks the face box across frames (x, y, w, h as floats), smoothed."""
    def __init__(self, every=3, ease=0.25):
        self.box, self.n, self.every, self.ease = None, 0, every, ease
        self.skin = None

    def update(self, bgr):
        if self.n % self.every == 0 or self.box is None:
            g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
            m = max(24, min(bgr.shape[:2]) // 8)
            faces = _DET.detectMultiScale(g, 1.1, 5, minSize=(m, m))
            if len(faces):
                f = np.array(max(faces, key=lambda r: r[2] * r[3]), np.float32)
                self.box = f if self.box is None else self.box + (f - self.box) * self.ease * self.every
        self.n += 1
        self.skin = skin_mask(bgr)
        return self


def skin_mask(bgr):
    ycc = cv2.cvtColor(bgr, cv2.COLOR_BGR2YCrCb)
    m = cv2.inRange(ycc, (40, 135, 80), (250, 180, 130)).astype(np.float32) / 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    k = max(3, (min(bgr.shape[:2]) // 40) | 1)
    return cv2.GaussianBlur(m, (k * 2 + 1, k * 2 + 1), 0)[..., None]


def ellipse(shape, cx, cy, rx, ry, soft=0.5):
    """Soft elliptical mask (1 inside, fading to 0), shape (h, w, 1)."""
    h, w = shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - cx) / max(rx, 1)) ** 2 + ((yy - cy) / max(ry, 1)) ** 2)
    return np.clip((1 + soft - d) / soft, 0, 1)[..., None]


def _region(st, fx, fy, rx, ry, shape, soft=0.6):
    if st.box is None: return None
    x, y, w, h = st.box
    return ellipse(shape, x + fx * w, y + fy * h, rx * w, ry * h, soft)


# ---------------- filters ----------------

def redness(f, st, amount=0.55):
    m = st.skin
    lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32)
    sk = m[..., 0] > 0.5
    if sk.sum() < 200: return f
    med = np.median(lab[..., 1][sk])
    a = lab[..., 1]
    lab[..., 1] = a - np.clip(a - med, 0, None) * amount * m[..., 0]
    lab[..., 0] += 4 * m[..., 0]
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def smooth(f, st, amount=0.7):
    m = st.skin
    s = max(3, min(f.shape[:2]) // 60)
    base = f.astype(np.float32)
    sm = cv2.bilateralFilter(f, 0, 28, s).astype(np.float32)
    sm += 0.35 * (base - cv2.GaussianBlur(base, (0, 0), 1.0))
    return np.clip(base * (1 - m * amount) + sm * m * amount, 0, 255).astype(np.uint8)


def under_eye(f, st, amount=0.6):
    if st.box is None: return f
    lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]
    # dark circles sit just below the eyes; cheeks below that are the reference brightness
    eyes = np.maximum(_region(st, 0.31, 0.53, 0.15, 0.07, f.shape), _region(st, 0.69, 0.53, 0.15, 0.07, f.shape))[..., 0]
    cheek = np.maximum(_region(st, 0.30, 0.66, 0.12, 0.07, f.shape, 0.1), _region(st, 0.70, 0.66, 0.12, 0.07, f.shape, 0.1))[..., 0] > 0.5
    if cheek.sum() < 20: return f
    ref = np.median(L[cheek])
    lift = np.clip(ref - L, 0, None) * amount * eyes
    lab[..., 0] = L + lift
    lab[..., 1:] = 128 + (lab[..., 1:] - 128) * (1 - 0.3 * amount * eyes[..., None])   # less purple/blue cast
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def ring_light(f, st, amount=0.35):
    if st.box is None: return f
    m = _region(st, 0.5, 0.55, 0.75, 0.85, f.shape, 0.9)
    lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]
    lab[..., 0] = L + (255 - L) * 0.16 * amount * m[..., 0] + 10 * amount * m[..., 0] * (1 - L / 255)  # lift, more in shadows
    lab[..., 2] += 3 * amount * m[..., 0]                                                         # slightly warm
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def eye_pop(f, st, amount=0.6):
    if st.box is None: return f
    m = _region(st, 0.5, 0.42, 0.48, 0.13, f.shape, 0.7)
    base = f.astype(np.float32)
    sharp = base + (base - cv2.GaussianBlur(base, (0, 0), 1.2)) * 1.4
    mean = cv2.GaussianBlur(base, (0, 0), 6)
    sharp = mean + (sharp - mean) * 1.12
    return np.clip(base * (1 - m * amount) + sharp * m * amount, 0, 255).astype(np.uint8)


def shine(f, st, amount=0.45):
    m = st.skin[..., 0]
    lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]
    sk = m > 0.5
    if sk.sum() < 200: return f
    hi = np.percentile(L[sk], 88)
    over = np.clip(L - hi, 0, None)
    lab[..., 0] = L - over * 0.6 * amount * m
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def glow(f, st, amount=0.25):
    base = f.astype(np.float32)
    bright = np.clip(base - 185, 0, None) * 1.6
    bloom = cv2.GaussianBlur(bright, (0, 0), max(4, min(f.shape[:2]) / 25))
    out = base + bloom * amount
    out = out * (1 - 0.12 * amount) + cv2.GaussianBlur(base, (0, 0), 2) * 0.12 * amount
    return np.clip(out, 0, 255).astype(np.uint8)


FILTERS = {"redness": redness, "smooth": smooth, "under_eye": under_eye, "ring_light": ring_light,
           "eye_pop": eye_pop, "shine": shine, "glow": glow}
PRESETS = {"beauty": ["redness", "smooth"], "pro": ["redness", "smooth", "under_eye", "shine", "ring_light", "eye_pop"]}


def apply(f, st, names):
    for n in names: f = FILTERS[n](f, st)
    return f


# ---------------- CLI ----------------

def _probe(video, key):
    return subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", f"stream={key}", "-of", "csv=p=0", video],
                          capture_output=True, text=True).stdout.strip()


def _grab(video, t, vf, w, h, n=1):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", video, "-frames:v", str(n), "-vf", vf,
                          "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True).stdout
    return [np.frombuffer(raw[i * w * h * 3:(i + 1) * w * h * 3], np.uint8).reshape(h, w, 3) for i in range(n)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--crop"); ap.add_argument("--out")
    ap.add_argument("--filters"); ap.add_argument("--preset", choices=list(PRESETS))
    ap.add_argument("--grid", type=float, help="second to sample: writes a labelled comparison of every filter")
    a = ap.parse_args()
    if a.crop:
        w, h, x, y = map(int, a.crop.split(":")); vf = f"crop={w}:{h}:{x}:{y}"
    else:
        w, h = map(int, _probe(a.video, "width,height").split(",")); vf = "null"

    if a.grid is not None:
        frames = _grab(a.video, a.grid, vf, w, h, 8)       # a few frames so the tracker settles
        st = FaceState(every=1)
        for fr in frames: st.update(fr)
        f = frames[-1]
        x, y, bw, bh = st.box if st.box is not None else (w * 0.3, h * 0.2, w * 0.4, h * 0.6)
        x0, y0 = int(max(0, x - bw * 0.45)), int(max(0, y - bh * 0.35)); x1, y1 = int(min(w, x + bw * 1.45)), int(min(h, y + bh * 1.5))
        zoom = lambda im: cv2.resize(im[y0:y1, x0:x1], (300, int(300 * (y1 - y0) / (x1 - x0))), interpolation=cv2.INTER_CUBIC)
        tiles = [("before", f)] + [(n, FILTERS[n](f, st)) for n in FILTERS] + [(f"preset {p}", apply(f, st, PRESETS[p])) for p in PRESETS]
        cells = []
        for name, im in tiles:
            z = zoom(im).copy()
            cv2.putText(z, name, (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 0), 4, cv2.LINE_AA)
            cv2.putText(z, name, (8, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2, cv2.LINE_AA)
            cells.append(z)
        while len(cells) % 5: cells.append(np.zeros_like(cells[0]))
        grid = np.vstack([np.hstack(cells[i:i + 5]) for i in range(0, len(cells), 5)])
        out = a.out or "face_filters_grid.png"; cv2.imwrite(out, grid); print("grid ->", out); return

    names = PRESETS[a.preset] if a.preset else [n.strip() for n in (a.filters or "redness,smooth").split(",")]
    for n in names:
        if n not in FILTERS: raise SystemExit(f"unknown filter {n}; have {', '.join(FILTERS)}")
    out = a.out or os.path.splitext(a.video)[0] + f" - face {'+'.join(names)}.mp4"
    fps = _probe(a.video, "r_frame_rate")
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", a.video, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", fps, "-i", "-",
                            "-i", a.video, "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-crf", "14", "-preset", "medium",
                            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", out], stdin=subprocess.PIPE)
    st, n = FaceState(), 0
    while True:
        buf = dec.stdout.read(w * h * 3)
        if len(buf) < w * h * 3: break
        f = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        enc.stdin.write(apply(f, st.update(f), names).tobytes()); n += 1
    enc.stdin.close(); enc.wait(); dec.wait()
    print(f"{n} frames, filters {names} -> {out}")


if __name__ == "__main__":
    main()
