"""PnL "lose lose lose... win" trend edit (recreates @jeff.pnl's format with Icy's own cards).

Cuts land on the beats of the sound "sonido original" by Lyam González (TikTok music id
7424164836616850181, saved in assets/sounds). Writes two files: one with the sound baked in, and a
silent one for adding the sound in TikTok at 0:00 instead.
usage: python pnl_trend.py
"""
import os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CLIPS = r"C:\Users\angel\OneDrive\Desktop\use for video"
OUT = os.path.join(ROOT, "out", "pnl trend - lose lose win - EDIT (with sound).mp4")
OUT_SILENT = os.path.join(ROOT, "out", "pnl trend - lose lose win - EDIT (silent).mp4")
SOUND = os.path.join(ROOT, "assets", "sounds", "lyam-sonido-original.mp3")
FPS, END = 30, 24.92

# (cut time in s, clip, label, speed) — cut = when that card appears on screen.
# Cut times are the exact cut frames of the original trend video (@jeff.pnl), which starts at
# 0:00 of the sound; each one sits within ~0.05s of a syllable onset measured in the audio.
SHOTS = [
    (0.000,  "IMG_0672.MOV", "-$15.4K", 1),
    (2.000,  "IMG_0834.MOV", "-$4.91K", 1),
    (2.600,  "IMG_0830.MOV", "-$3.83K", 1),
    (3.267,  "IMG_0829.MOV", "-$5.39K", 1),
    (5.000,  "IMG_0828.MOV", "-$5.43K", 1),
    (5.633,  "IMG_0833.MOV", "-$5.23K", 1),
    (6.500,  "IMG_0832.MOV", "-$6.65K", 1),
    (7.067,  "IMG_0667.MOV", "+$22.5K", 1),   # first 勝って
    (8.300,  "IMG_0673.MOV", "-$15.3K", 1),
    (9.233,  "IMG_0679.MOV", "-$9.64K", 1),
    (10.300, "IMG_0831.MOV", "-$7.15K", 1),
    (11.100, "IMG_0666.MOV", "+$25.8K", 1),   # 勝って
    (12.167, "IMG_0678.MOV", "-$10.3K", 1),
    (13.133, "IMG_0677.MOV", "-$10.7K", 1),
    (13.567, "IMG_0668.MOV", "+$26.8K", 1),   # 勝って
    (13.933, "IMG_0669.MOV", "-$45.7K", 1),   # biggest loss right before the turn
    (15.467, "IMG_0665.MOV", "+$34.9K", 1),   # win streak: 勝って勝って勝って…
    (16.267, "IMG_0658.MOV", "+$38.3K", 1),
    (17.400, "IMG_0663.MOV", "+$39.4K", 1),
    (17.900, "IMG_0662.MOV", "+$42.2K", 1),
    (18.333, "IMG_0664.MOV", "+$45.8K", 1),
    (18.767, "IMG_0661.MOV", "+$54.4K", 1),
    (19.233, "IMG_0660.MOV", "+$59K", 1),
    (19.833, "IMG_0659.MOV", "+$68.6K", 1),
    (21.060, "IMG_0823.MOV", "+$597K", 1),    # lands on the final …勝った
    (22.433, "IMG_0825.MOV", "+$850K", 1),    # the big hit at 22.43s, held to the end
]
SKIP = 0.25  # skip the first moment of each clip (camera settling)


def dur(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True).stdout)


def main():
    args, f = [], []
    for k, (t, clip, label, speed) in enumerate(SHOTS):
        nxt = SHOTS[k + 1][0] if k + 1 < len(SHOTS) else END
        frames = round(nxt * FPS) - round(t * FPS)          # frame-exact so cuts never drift off the beat
        need = frames / FPS * speed                        # source seconds this slot consumes
        path = os.path.join(CLIPS, clip)
        start = max(0.0, min(SKIP, dur(path) - need - 0.05))
        if dur(path) - start < need - 0.01:
            raise SystemExit(f"{clip} ({label}) is too short for its {frames / FPS:.2f}s slot")
        args += ["-ss", f"{start:.3f}", "-t", f"{need + 0.2:.3f}", "-i", path]
        f.append(f"[{k}:v]setpts=(PTS-STARTPTS)/{speed},fps={FPS},scale=1080:1920:force_original_aspect_ratio=increase,"
                 f"crop=1080:1920,setsar=1,trim=end_frame={frames},setpts=PTS-STARTPTS[v{k}]")
        print(f"{t:6.2f}s  {frames / FPS:4.2f}s  {label:>8}  {clip}")
    n = len(SHOTS)
    # no Discord banner on this one (Angel's call): the trend reads best with nothing over the cards
    args += ["-i", SOUND]
    f.append("".join(f"[v{k}]" for k in range(n)) + f"concat=n={n}:v=1:a=0[vo]")
    graph = os.path.join(HERE, "pnl_trend.filter")
    open(graph, "w").write(";\n".join(f))
    subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", *args, "-/filter_complex", graph,
                    "-map", "[vo]", "-map", f"{n}:a", "-t", f"{END}", "-c:v", "libx264", "-preset", "medium",
                    "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT],
                   check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OUT, "-f", "lavfi", "-t", f"{END}", "-i", "anullsrc=r=48000:cl=stereo",
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-shortest", "-movflags", "+faststart", OUT_SILENT],
                   check=True)
    print("wrote", OUT, "and", OUT_SILENT)


if __name__ == "__main__":
    main()
