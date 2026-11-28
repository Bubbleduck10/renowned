"""Cut the person out of a video (for "text behind you" and putting yourself in front of charts).

    python cutout_video.py <video> [--out remotion/public/cutouts/<name>.webm] [--start 0 --dur 0] [--size 512]

For every frame a person-segmentation model makes a mask — MediaPipe selfie segmenter by default
(fast, clean on busy backgrounds; model in ~/.mediapipe), or --engine rembg (u2net_human_seg);
masks are smoothed over time to stop flicker, then the person is written as a transparent
WebM (VP9 + alpha) that Remotion layers on top of the original:
    <OffthreadVideo src=original/>  ->  <BigText/>  ->  <OffthreadVideo src=cutout transparent/>
"""
import argparse, os, subprocess, sys, time
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--out", default=None)
    ap.add_argument("--start", type=float, default=0); ap.add_argument("--dur", type=float, default=0)
    ap.add_argument("--size", type=int, default=768, help="mask resolution (long side) — higher = finer edges, slower")
    ap.add_argument("--engine", choices=["mediapipe", "rembg"], default="mediapipe")
    a = ap.parse_args()
    if a.engine == "mediapipe":
        import mediapipe as mp
        from mediapipe.tasks.python import vision, BaseOptions
        model = os.path.join(os.path.expanduser("~"), ".mediapipe", "selfie_segmenter.tflite")
        if not os.path.exists(model):
            import urllib.request; os.makedirs(os.path.dirname(model), exist_ok=True)
            urllib.request.urlretrieve("https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite", model)
        seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(base_options=BaseOptions(model_asset_path=model), output_confidence_masks=True))
        def mask_of(img):
            r = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(np.asarray(img))))
            return np.clip((r.confidence_masks[0].numpy_view()[..., 0] - 0.35) / 0.3, 0, 1)   # soft but tight edge
    else:
        from rembg import new_session, remove
        sess = new_session("u2net_human_seg")
        def mask_of(img):
            return np.asarray(remove(img, session=sess, only_mask=True, post_process_mask=True), np.float32) / 255
    name = os.path.splitext(os.path.basename(a.video))[0]
    out = a.out or os.path.join(ROOT, "remotion", "public", "cutouts", f"{name}.webm")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    w, h = map(int, subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                                    "-of", "csv=p=0", a.video], capture_output=True, text=True).stdout.strip().split(","))
    trim = ["-ss", str(a.start)] + (["-t", str(a.dur)] if a.dur else [])
    sc = a.size / max(w, h); mw, mh = int(w * sc) // 2 * 2, int(h * sc) // 2 * 2
    # decode small frames for the model
    dec = subprocess.Popen(["ffmpeg", "-v", "error", *trim, "-i", a.video, "-vf", f"fps=30,scale={mw}:{mh}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                           stdout=subprocess.PIPE)
    # encode: original frames + mask (as alpha) -> VP9 with alpha
    mask_path = out + ".mask.raw"
    n, prev, t0 = 0, None, time.time()
    with open(mask_path, "wb") as mf:
        while True:
            buf = dec.stdout.read(mw * mh * 3)
            if len(buf) < mw * mh * 3: break
            img = Image.frombuffer("RGB", (mw, mh), buf)
            m = mask_of(img)
            if prev is not None: m = 0.6 * m + 0.4 * prev           # temporal smoothing (less edge flicker)
            prev = m
            mf.write((m * 255).astype(np.uint8).tobytes()); n += 1
            if n % 60 == 0: print(f"  {n} frames, {n / (time.time() - t0):.1f} fps", flush=True)
    dec.wait()
    print(f"masks done: {n} frames in {time.time() - t0:.0f}s")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *trim, "-i", a.video,
                    "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{mw}x{mh}", "-r", "30", "-i", mask_path,
                    "-filter_complex", f"[0:v]fps=30,format=rgba[v];[1:v]scale={w}:{h}:flags=bicubic,boxblur=2:1,format=gray[m];[v][m]alphamerge,format=yuva420p[o]",
                    "-map", "[o]", "-frames:v", str(n), "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "4M", "-auto-alt-ref", "0", "-an", out], check=True)
    os.remove(mask_path)
    print("cutout ->", out)


if __name__ == "__main__":
    main()
