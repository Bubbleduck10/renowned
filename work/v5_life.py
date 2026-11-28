"""Video 5: lifestyle montage in the Iman Gadzhi letterbox style (LifeCine composition).
Each shot is cut from the source to an exact beat length (melodic house, 123 BPM) and normalised to
1080x1920 30fps; the composition letterboxes it to a 16:9 band, grades it and adds labels.
"""
import json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r"C:/Users/angel/OneDrive/Desktop/use for video/5 lifestyle"
PUB = os.path.join(ROOT, "remotion", "public", "drafts", "v5-life"); os.makedirs(PUB, exist_ok=True)
SONG, SONG_START, BPM = "music/house-02.mp3", 2.218, 123.0  # start on a downbeat
BEAT = 60 / BPM

# (file, start sec in source, beats, focus y 0-1 for the 16:9 crop, label, clip-audio volume)
SHOTS = [
    ("69FE1B0D-25D0-4D5C-B442-61ED42B34A8B.mp4", 3.6, 4, 0.45, "wheels up", 0),
    ("IMG_0094.MOV", 0.5, 4, 0.85, "", 0),
    ("IMG_4772.MOV", 0.4, 4, 0.55, "", 0),
    ("IMG_4287.MOV", 3.0, 4, 0.78, "", 0),
    ("IMG_4445.MOV", 2.0, 2, 0.72, "", 0),
    ("IMG_4249.MOV", 0.4, 2, 0.55, "", 0),
    ("IMG_1077.MOV", 2.2, 4, 0.66, "las vegas grand prix", 0.55),
    ("ajNeJyS539UctKCf.mp4", 38.0, 2, 0.45, "", 0),
    ("STACK", 0, 6, 0.5, "f1 hospitality", 0),
    ("IMG_1079.MOV", 3.0, 4, 0.62, "", 0.35),
    ("IMG_1092.MOV", 12.4, 4, 0.8, "xs · wynn", 0),
    ("IMG_0971.MOV", 2.0, 2, 0.45, "", 0),
    ("IMG_2593.MP4", 1.0, 2, 0.4, "", 0),
    ("IMG_4639.MOV", 5.0, 2, 0.5, "", 0),
    ("IMG_0183.MOV", 1.5, 8, 0.72, "", 0.3),
]
# photo-stack flurry: stills that land one on top of another
STACK = [("IMG_1080.PNG", None), ("IMG_1075.MOV", 15.0), ("ajNeJyS539UctKCf.mp4", 47.7), ("IMG_1092.MOV", 3.8)]

def run(c): subprocess.run(c, check=True)
shots, t = [], 0.0
for i, (f, s, beats, fy, label, avol) in enumerate(SHOTS):
    dur = beats * BEAT
    item = {"from": round(t, 3), "dur": round(dur, 3), "fy": fy, "label": label}
    if f == "STACK":
        imgs = []
        for k, (sf, st) in enumerate(STACK):
            out = os.path.join(PUB, f"stack{k}.jpg")
            if st is None: run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(SRC, sf), "-vf", "scale=-2:1100", "-q:v", "3", out])
            else: run(["ffmpeg", "-v", "error", "-y", "-ss", str(st), "-i", os.path.join(SRC, sf), "-frames:v", "1", "-vf", "scale=-2:1100", "-q:v", "3", out])
            imgs.append(f"drafts/v5-life/stack{k}.jpg")
        item.update({"kind": "stack", "imgs": imgs, "bg": "drafts/v5-life/shot07.mp4"})
    else:
        out = os.path.join(PUB, f"shot{i:02d}.mp4")
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(s), "-t", f"{dur + 0.2:.3f}", "-i", os.path.join(SRC, f),
             "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30", "-c:v", "libx264", "-crf", "17",
             "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", out])
        item.update({"kind": "video", "src": f"drafts/v5-life/shot{i:02d}.mp4", "vol": avol})
    shots.append(item); t += dur

props = {"shots": shots, "total": round(t, 3), "song": SONG, "songStart": SONG_START, "beat": BEAT}
json.dump(props, open(os.path.join(PUB, "props.json"), "w", encoding="utf8"), indent=1)
print(f"{len(shots)} shots, {t:.1f}s")
