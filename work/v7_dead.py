"""Video 7: "still making money in a dead market" -- 60s Axiom Pulse recording, NO face cam.
FaceScreen with face="" -> hook header on top, Axiom (Final Stretch + Migrated columns) under it."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
from make_draft import VOICE_CHAIN, FILLERS, norm, silences

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r"C:/Users/angel/Videos/Captures/2026-11-25 14-40-46.mkv"
WORK = os.path.join(ROOT, "work", "v7-dead")
PUB = os.path.join(ROOT, "remotion", "public", "drafts", "v7-dead"); os.makedirs(PUB, exist_ok=True)
run = lambda c: subprocess.run(c, check=True)
CROP = "980:760:930:250"
if not os.path.exists(os.path.join(PUB, "screen.mp4")):
    run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-vf", f"crop={CROP},fps=30", "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-pix_fmt", "yuv420p", "-an", os.path.join(PUB, "screen.mp4")])
    run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-af", VOICE_CHAIN, "-ac", "1", "-ar", "48000", os.path.join(PUB, "voice.wav")])

words = json.load(open(os.path.join(WORK, "words.json")))
drop = {k for k, w in enumerate(words) if norm(w["w"]) in FILLERS}
keep = [(0.0, 3.45), (4.75, 59.2)]          # cut "It's actually a good question."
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
keep = [(round(s, 3), round(e, 3)) for s, e in keep if e - s >= 0.12]
def out_t(t):
    acc = 0.0
    for s, e in keep:
        if t >= e: acc += e - s
        elif t >= s: return acc + t - s
        else: return acc
    return acc
T = lambda s: round(out_t(s), 3)

cap = []
for k, w in enumerate(words):
    if k in drop or not any(s - 0.15 <= w["s"] < e - 0.04 for s, e in keep): continue
    t = w["w"]
    if 11 < w["s"] < 13: t = {"on": "in", "in": "on"}.get(t, t)          # "getting on in" -> "getting in on"
    if 42.4 < w["s"] < 43.0: t = {"you": "you're", "learn": "learning"}.get(t, t)
    if 23.5 < w["s"] < 25.5: t = {"to": "and", "an": ""}.get(t, t)   # "go to an experiment" -> "go and experiment"
    t = re.sub(r"^percentage$", "%", t)
    if not t: continue
    cap.append({"t": t, "s": T(w["s"]), "e": T(max(w["e"], w["s"] + 0.08))})
merged = []
for c in cap:
    if merged and re.match(r"^[,.%]", c["t"]): merged[-1] = {**merged[-1], "t": merged[-1]["t"] + c["t"], "e": c["e"]}
    else: merged.append(c)
cap = merged
W = lambda txt, after=0: next(w["s"] for w in words if w["w"].lower().strip(".,?") == txt and w["s"] >= after)

props = {
    "face": "", "header": "how am I still<br/>making money in a<br/><span style='color:#ff4d5e'>dead</span> market?", "headerH": 470,
    "screen": "drafts/v7-dead/screen.mp4", "screenAspect": 980 / 760, "voice": "drafts/v7-dead/voice.wav",
    "segments": [{"a": s, "b": e} for s, e in keep], "words": cap, "total": round(sum(e - s for s, e in keep), 3),
    "song": "music/house-vibez.mp3", "songStart": 16.7, "songVolume": 0.32,
    "titles": [
        {"s": T(W("really")) - 0.25, "kicker": "STEP 1", "text": "FIT THE MARKET", "icon": "icons/eyes.png", "sfx": "trans_soft_wind", "vol": 0.28},
        {"s": T(W("don't", 15)), "kicker": "STEP 2", "text": "DON'T FORCE TRADES", "sfx": "trans_swipe", "vol": 0.22},
        {"s": T(W("finding", 26)) - 0.4, "kicker": "MY STYLE", "text": "BUY THE DIP OFF BOND", "icon": "icons/chart_up.png", "sfx": "trans_soft_wind", "vol": 0.28},
        {"s": T(W("watching", 42)) - 0.3, "kicker": "STEP 3", "text": "WATCH & LEARN", "sfx": "trans_swipe", "vol": 0.22},
    ],
    "keywords": [
        {"s": T(W("70", 29)), "text": "-70%", "sfx": "pop_light", "vol": 0.3},
        {"s": T(W("scalp", 32)), "text": "SCALP", "sfx": "pop_light", "vol": 0.25},
    ],
    "cards": [],
}
json.dump(props, open(os.path.join(PUB, "props.json"), "w"), indent=1)
print(f"{len(keep)} pieces, {props['total']:.1f}s kept of 60.6s")
print(" ".join(c["t"] for c in cap))
print([(t["kicker"], t["s"]) for t in props["titles"]], [(k["text"], k["s"]) for k in props["keywords"]])
