"""Video 1 (GTA launch night, 3 trades): cut list + media + props for the FaceScreen composition.
Source: OBS recording 1920x1080 with the face cam box at 478x268 top-left and Axiom on the right.
"""
import json, os, re, subprocess, sys, shutil
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
from make_draft import VOICE_CHAIN, FILLERS, norm, silences

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r"C:/Users/angel/OneDrive/Desktop/use for video/1 gta launch night/2026-11-24 15-59-30.mkv"
SHOTS = r"C:/Users/angel/OneDrive/Desktop/use for video/1 gta launch night"
WORK = os.path.join(ROOT, "work", "v1-launch")
PUB = os.path.join(ROOT, "remotion", "public", "drafts", "v1-launch")
os.makedirs(PUB, exist_ok=True)
run = lambda c: subprocess.run(c, check=True)

# ---- media (full length, source time) ----
if not os.path.exists(os.path.join(PUB, "screen.mp4")):
    run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-vf", "crop=1162:840:478:195,fps=30", "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", "-an", os.path.join(PUB, "screen.mp4")])
    run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(WORK, "face_beauty.mp4"), "-vf", "fps=30", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt", "yuv420p", "-an", os.path.join(PUB, "face.mp4")])
    run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-af", VOICE_CHAIN, "-ac", "1", "-ar", "48000", os.path.join(PUB, "voice.wav")])
    for n, f in [("card_day", "calendar-day-pnl.png"), ("card_dolores", "token-pnl (2).png"), ("card_dcty", "token-pnl (1).png")]:
        shutil.copy(os.path.join(SHOTS, f), os.path.join(PUB, n + ".png"))

# ---- cut list ----
words = json.load(open(os.path.join(WORK, "words.json")))
for w in words: w["w"] = w["t"]
DROP_IDX = set(range(408, 412)) | set(range(430, 437))       # "if you guys wanna" ; first "where you can find extensions and other"
# caption words for the restarted takes (times from the tighter re-transcription)
for t, a, b in [("Here's", 13.74, 13.92), ("how", 13.92, 13.98), ("I", 13.98, 14.08), ("made", 14.08, 14.2), ("over", 14.2, 14.36),
                ("I", 49.84, 49.95), ("started", 49.95, 50.15), ("off", 50.15, 50.3), ("having", 50.3, 50.48), ("a", 50.48, 50.6),
                ("if", 123.72, 123.84)]:
    words.append({"t": t, "w": t, "s": a, "e": b})
order = sorted(range(len(words)), key=lambda k: words[k]["s"])
for k in list(range(40, 45)) + [128]: words[k]["skip"] = True
drop = DROP_IDX | {k for k, w in enumerate(words) if norm(w["w"]) in FILLERS}
keep = [(12.0, 19.0), (46.2, 137.45)]                         # hook take 3 ; trades + CTA (skips the trade-1 false starts)

def subtract(segs, x, y):
    o = []
    for s, e in segs:
        if y <= s or x >= e: o.append((s, e)); continue
        if s < x: o.append((s, x))
        if y < e: o.append((y, e))
    return o
for s, e in silences(os.path.join(PUB, "voice.wav")):
    keep = subtract(keep, s + 0.1, e - 0.1)
for k in sorted(drop):
    keep = subtract(keep, words[k]["s"] - 0.02, words[k]["e"] + 0.02)
keep = subtract(keep, 130.0, 131.6)                            # stray breath between the two "where"s
# restarts the long-word transcript hid (checked with a tighter re-transcription):
keep = subtract(keep, 11.0, 13.6)     # "here's how I made," -> restart "here's how I made over 12k"
keep = subtract(keep, 40.0, 49.7)     # "I started off having" -> restart
keep = subtract(keep, 122.6, 123.6)   # "if you guys want to" -> "if you guys don't use..."
keep = [(round(s, 3), round(e, 3)) for s, e in keep if e - s >= 0.12]

def out_t(t):
    acc = 0.0
    for s, e in keep:
        if t >= e: acc += e - s
        elif t >= s: return acc + t - s
        else: return acc
    return acc

FIX = [(r"^soul$", "SOL"), (r"^walking$", "watching"), (r"^oddest$", "")]
CAP_DROP = {367, 368}            # "I'm not" before "making just over five six thousand" (misheard)
cap = []
for k in order:
    w = words[k]
    # whisper stretches word ends into the pause after them, so a word counts as kept if its
    # first ~0.15s is inside a kept piece
    if k in drop or k in CAP_DROP or w.get("skip") or not any(s - 0.15 <= w["s"] < e - 0.04 for s, e in keep): continue
    t = w["w"]
    if 100 < w["s"] < 125:   # the fixes only apply in the trade-3 / CTA stretch where whisper misheard
        for a, b in FIX: t = re.sub(a, b, t, flags=re.I)
    if k in (451, 452, 453):
        t = {451: "memecoin", 452: "", 453: "trading"}[k]
    if not t: continue
    cap.append({"t": t, "s": round(out_t(w["s"]), 3), "e": round(out_t(max(w["e"], w["s"] + 0.08)), 3)})

# glue split tokens back together ("$5" ",000" -> "$5,000", "50" "%" -> "50%")
merged = []
for c in cap:
    if merged and re.match(r"^[,.%]", c["t"]): merged[-1] = {**merged[-1], "t": merged[-1]["t"] + c["t"], "e": c["e"]}
    else: merged.append(c)
cap = merged
T = lambda s: round(out_t(s), 3)
props = {
    "face": "drafts/v1-launch/face.mp4", "screen": "drafts/v1-launch/screen.mp4", "voice": "drafts/v1-launch/voice.wav",
    "segments": [{"a": s, "b": e} for s, e in keep], "words": cap, "total": round(sum(e - s for s, e in keep), 3),
    "song": "music/house-vibez.mp3", "songStart": 16.7, "songVolume": 0.32,
    # sounds kept subtle (Angel: opening hit was too loud; titles get a soft whoosh)
    "titles": [
        {"s": T(49.82), "kicker": "TRADE 1", "text": "DOLORES", "icon": "icons/snake.svg", "sfx": "trans_soft_wind", "vol": 0.3},
        {"s": T(77.22) + 2.0, "kicker": "TRADE 2", "text": "MONEY SHIFT", "icon": "icons/bank.svg", "sfx": "trans_swipe", "vol": 0.25},
        {"s": T(97.0), "kicker": "TRADE 3", "text": "DCTY", "icon": "icons/city.svg", "sfx": "trans_soft_wind", "vol": 0.3},
    ],
    "keywords": [
        {"s": T(14.36), "text": "$12K", "sfx": "pop_light", "vol": 0.3},
        {"s": T(94.96), "text": "2x", "sfx": "pop_hard", "vol": 0.35},
        {"s": T(120.88), "text": "150 SOL", "sfx": "pop_hard", "vol": 0.35},
    ],
    "cards": [
        {"s": T(14.9), "dur": 2.2, "img": "drafts/v1-launch/card_day.png", "sfx": "money_coins_handling", "vol": 0.25},
        # in-game shots of what Angel is describing (sources in work/v1-launch/img_dl/SOURCES.txt)
        {"s": T(59.5), "dur": 2.3, "img": "drafts/v1-launch/img_fridge.jpg", "kind": "photo", "sfx": "cam_shutter", "vol": 0.22},
        {"s": T(62.6), "dur": 2.4, "img": "drafts/v1-launch/img_snake.jpg", "kind": "photo"},
        {"s": T(77.22), "dur": 1.9, "img": "drafts/v1-launch/card_dolores.png", "sfx": "coins", "vol": 0.3},
        {"s": T(85.4), "dur": 2.6, "img": "drafts/v1-launch/img_moneyshift.jpg", "kind": "photo", "sfx": "cam_digital_shutter", "vol": 0.22},
        {"s": T(102.7), "dur": 2.9, "img": "drafts/v1-launch/img_dcty.jpg", "kind": "photo", "sfx": "cam_shutter", "vol": 0.22},
        {"s": T(113.7), "dur": 3.4, "img": "drafts/v1-launch/card_dcty.png", "sfx": "coins", "vol": 0.3},
        {"s": T(121.4), "dur": 2.4, "img": "drafts/v1-launch/card_day.png", "sfx": "fx_sparkle", "vol": 0.25},
    ],
}
json.dump(props, open(os.path.join(PUB, "props.json"), "w"), indent=1)
print(f"{len(keep)} pieces, {props['total']:.1f}s kept of 143s")
print(" ".join(w["t"] for w in cap))
