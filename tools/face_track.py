"""Follow a face so horizontal footage can be cropped to vertical with you always centred.

    python face_track.py <video> [--reframe out.mp4] [--json track.json] [--aspect 9:16]

Detects the face every frame (OpenCV), fills gaps, then smooths the path heavily so the virtual
camera glides instead of jittering (a "dead zone" ignores tiny head moves). Outputs:
  --json     [{t, cx, cy}] normalised 0-1 — pass as `track` in a Draft props.json
  --reframe  a ready 1080x1920 (or chosen aspect) mp4 that follows the face (audio kept)
"""
import argparse, json, os, subprocess
import cv2
import numpy as np


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--reframe"); ap.add_argument("--json"); ap.add_argument("--aspect", default="9:16")
    a = ap.parse_args()
    cap = cv2.VideoCapture(a.video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30; W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    xs, ys, n = [], [], 0
    while True:
        ok, fr = cap.read()
        if not ok: break
        g = cv2.cvtColor(cv2.resize(fr, (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
        faces = det.detectMultiScale(g, 1.15, 5, minSize=(max(24, W // 40), max(24, W // 40)))
        if len(faces):
            x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
            xs.append((x + w / 2) * 2 / W); ys.append((y + h / 2) * 2 / H)
        else:
            xs.append(np.nan); ys.append(np.nan)
        n += 1
    cap.release()
    x = np.array(xs); y = np.array(ys)
    found = ~np.isnan(x)
    print(f"{n} frames, face found in {found.mean() * 100:.0f}%")
    if not found.any(): raise SystemExit("no face found")
    idx = np.arange(n)
    x = np.interp(idx, idx[found], x[found]); y = np.interp(idx, idx[found], y[found])
    # dead zone + heavy smoothing (two-pass exponential, forward and backward = no lag)
    def smooth(v, alpha=0.06, dead=0.03):
        held = v.copy()
        for i in range(1, len(v)):
            held[i] = held[i - 1] if abs(v[i] - held[i - 1]) < dead else v[i]
        f = held.copy()
        for i in range(1, len(f)): f[i] = f[i - 1] + alpha * (f[i] - f[i - 1])
        for i in range(len(f) - 2, -1, -1): f[i] = f[i + 1] + alpha * (f[i] - f[i + 1])
        return f
    cx, cy = smooth(x), smooth(y, dead=0.05)
    track = [{"t": round(i / fps, 3), "cx": round(float(cx[i]), 4), "cy": round(float(cy[i]), 4)} for i in range(n)]
    if a.json:
        json.dump(track, open(a.json, "w")); print("track ->", a.json)
    if a.reframe:
        aw, ah = map(int, a.aspect.split(":"))
        ch = H; cw = int(H * aw / ah) // 2 * 2
        if cw > W: cw = W; ch = int(W * ah / aw) // 2 * 2
        cmds = os.path.splitext(a.reframe)[0] + ".cmds.txt"
        with open(cmds, "w") as fh:
            for i in range(n):
                px = int(min(max(cx[i] * W - cw / 2, 0), W - cw))
                fh.write(f"{i / fps:.4f} crop x {px};\n")
        outw, outh = (1080, 1920) if ah > aw else (1920, 1080) if aw > ah else (1080, 1080)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-filter_complex",
                        f"[0:v]sendcmd=f='{cmds.replace(os.sep, '/').replace(':', chr(92) + ':')}',crop={cw}:{ch}:0:{(H - ch) // 2},scale={outw}:{outh}:flags=lanczos[v]",
                        "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-crf", "19", "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "copy", a.reframe], check=True)
        os.remove(cmds); print("reframed ->", a.reframe)


if __name__ == "__main__":
    main()
