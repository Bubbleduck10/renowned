"""Colour-grade footage with a named look, and/or make smooth slow motion.

    python grade.py <in> <out> --look warm_film [--slowmo 0.5]
    python grade.py <in> <out> --slowmo 0.4          (slow motion only)
    python grade.py --list

Looks are ffmpeg filter chains (baked into the file = best quality). The same looks exist as live
CSS presets in Remotion (<Grade look="warm_film">) for quick previews.
--slowmo uses motion interpolation (new in-between frames are generated), so 0.5x stays smooth
instead of stuttering — best on footage shot at 60fps.
"""
import argparse, subprocess, sys

LOOKS = {
    "warm_film":   "eq=contrast=1.06:saturation=0.88:gamma=1.02,colorbalance=rs=.06:gs=.02:bs=-.06:rh=.05:bh=-.05,"
                   "curves=preset=increase_contrast,vignette=PI/5,noise=alls=6:allf=t",
    "teal_orange": "eq=contrast=1.1:saturation=1.08,colorbalance=rs=-.08:gs=-.02:bs=.10:rh=.10:gh=.02:bh=-.10,vignette=PI/6",
    "moody_night": "eq=contrast=1.15:brightness=-0.04:saturation=0.8:gamma=0.95,colorbalance=bs=.08:bm=.05:rh=.03,vignette=PI/4",
    "clean_pop":   "eq=contrast=1.08:saturation=1.25:brightness=0.02,unsharp=5:5:0.6",
    "bw_contrast": "hue=s=0,eq=contrast=1.35:brightness=-0.02,vignette=PI/5,noise=alls=8:allf=t",
    "money_green": "eq=contrast=1.08:saturation=1.05,colorbalance=gs=.06:gm=.04:rh=-.02:bh=-.03,vignette=PI/6",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inp", nargs="?"); ap.add_argument("out", nargs="?")
    ap.add_argument("--look"); ap.add_argument("--slowmo", type=float, default=0); ap.add_argument("--list", action="store_true")
    a = ap.parse_args()
    if a.list or not a.inp:
        print("looks:", ", ".join(LOOKS)); return
    vf = []
    if a.slowmo:
        f = a.slowmo
        vf.append(f"minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,setpts=PTS/{f},fps=30")
    if a.look:
        if a.look not in LOOKS: sys.exit(f"unknown look; choose: {', '.join(LOOKS)}")
        vf.append(LOOKS[a.look])
    af = ["-af", f"atempo={max(0.5, a.slowmo)}" if a.slowmo >= 0.5 else "anull"] if a.slowmo else []
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", a.inp, "-vf", ",".join(vf), *af,
           "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p"]
    cmd += ["-an"] if a.slowmo and a.slowmo < 0.5 else ["-c:a", "aac"]
    subprocess.run(cmd + [a.out], check=True)
    print("->", a.out)


if __name__ == "__main__":
    main()
