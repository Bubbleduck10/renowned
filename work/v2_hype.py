"""Video 2: 6.5-min DOLORES launch-night trade -> ~33s hype cut (HypeTrade composition).
Video and voice are cut separately: the picture is a sequence of (sped-up) chart windows, the voice
is a few real-time lines laid on top. MC ticker values come from reading the screen every 12s.
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "tools"))
from make_draft import VOICE_CHAIN

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r"C:/Users/angel/OneDrive/Desktop/use for video/2 trade hype/2026-11-24 15-36-38.mkv"
WORK = os.path.join(ROOT, "work", "v2-hype")
PUB = os.path.join(ROOT, "remotion", "public", "drafts", "v2-hype"); os.makedirs(PUB, exist_ok=True)
words = json.load(open(os.path.join(WORK, "words.json")))

# MC (thousands) read off the screen at these source seconds
MC = [(0, 6.8), (10, 6.8), (24, 7.09), (36, 16.9), (48, 17.3), (72, 17.1), (108, 25.5), (120, 29.5), (132, 26.6), (144, 28.0),
      (156, 30.6), (180, 28.4), (192, 41.1), (216, 48.7), (228, 49.4), (252, 41.8), (288, 89.4), (292, 89.4)]
def mc_at(t):
    for (a, x), (b, y) in zip(MC, MC[1:]):
        if a <= t <= b: return x + (y - x) * (t - a) / (b - a)
    return MC[-1][1]

# PnL from the position (read off Axiom's Bought/Holding/PnL panel):
#   12s: bought 3.013, holding 3.169 at $6.78K MC  -> entry ~ $6.45K
#   288s: bought 9.112 total, holding 91.14 at $89.4K -> the add (6.099 SOL) came in near $11K ("I sent it" ~31s)
#   check: 216s at $48.7K -> model +40.5 SOL vs screen +39.01 (+428%), fees explain the gap
TOK1 = 3.013 / 6.45
TOK2 = 91.14 / 89.4 - TOK1
ADD_T = 31.5
def pnl_at(t):
    m = mc_at(t)
    if t < 11.0: return 0.0, 0.0
    if t < ADD_T: inv, val = 3.013, TOK1 * m
    else: inv, val = 9.112, (TOK1 + TOK2) * m
    return val - inv, (val - inv) / inv * 100

# sections: video windows (src a, src b) squeezed into `dur` output seconds; voice lines (src a, src b) laid in order
SECTIONS = [
    dict(name="hook", video=[(286.5, 288.9)], dur=None, voice=[(76.95, 78.95)], fixed=(82.03, 900)),
    dict(name="find", video=[(58.0, 62.0), (10.2, 11.5)], dur=None, voice=[(4.15, 8.6)], fixed=(0.0, 0)),
    dict(name="adds", video=[(28.0, 33.4)], dur=None, voice=[(21.15, 22.9), (31.0, 32.5)]),
    dict(name="ff1", video=[(36.5, 38.6), (44.6, 48.6), (64.6, 76.6), (88.6, 90.6), (96.6, 108.6)], dur=4.3, voice=[]),
    dict(name="stream", video=[(116.0, 118.6), (124.0, 131.0)], dur=None, voice=[(113.0, 113.95), (125.15, 127.1), (127.95, 129.45)]),
    dict(name="ff2", video=[(142.6, 146.6), (150.6, 158.6), (190.4, 192.8), (200.4, 203.6), (210.4, 218)], dur=4.0, voice=[]),
    dict(name="hold", video=[(224.6, 232.6), (248.6, 252.6), (276.6, 280.6)], dur=None, voice=[(243.9, 246.3), (247.25, 248.3)]),
    dict(name="finale", video=[(277.0, 281.0)], dur=4.0, voice=[], fixed=(90.32, 991)),   # real peak shown in the finale window
]
GAP = 0.18  # silence between voice lines

segs, voice_out, t = [], [], 0.0
for sec in SECTIONS:
    vlen = sum(b - a for a, b in sec["voice"]) + GAP * max(0, len(sec["voice"]) - 1)
    src_len = sum(b - a for a, b in sec["video"])
    dur = sec["dur"] or max(vlen + 0.25, 1.0)
    if sec["name"] == "stream": dur = vlen + 0.6
    speed = src_len / dur
    sec["start"], sec["end"], sec["speed"] = round(t, 3), round(t + dur, 3), round(speed, 2)
    # video pieces
    for a, b in sec["video"]:
        d = (b - a) / speed
        segs.append({"a": a, "b": b, "out": round(t, 3), "dur": round(d, 3), "speed": round(speed, 3), "sec": sec["name"]})
        t += d
    # voice lines
    vt = sec["start"] + (0.15 if sec["name"] != "hook" else 0.1)
    for a, b in sec["voice"]:
        voice_out.append({"a": a, "b": b, "out": round(vt, 3)}); vt += (b - a) + GAP
    t = sec["end"]
total = round(t, 3)

# ---- picture: one ffmpeg pass, chart region cropped, each piece retimed ----
CROP = "1170:900:470:60"
fc, labels = [], []
for i, s in enumerate(segs):
    fc.append(f"[0:v]trim={s['a']}:{s['b']},setpts=(PTS-STARTPTS)/{s['speed']},fps=30,crop={CROP},scale=1080:-2,setsar=1[v{i}]")
    labels.append(f"[v{i}]")
fc.append(f"{''.join(labels)}concat=n={len(segs)}:v=1:a=0[out]")
bg = os.path.join(PUB, "bg.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-filter_complex", ";".join(fc), "-map", "[out]", "-c:v", "libx264", "-crf", "17",
                "-preset", "fast", "-pix_fmt", "yuv420p", bg], check=True)

# ---- real PnL: Axiom's instant-trade panel, bottom row (bought | sold | holding | PnL), zoomed 3x ----
# Same timeline as bg.mp4, except: the "find" section shows the first buy (12s, before any adds), and any
# frame where the panel is not on screen (tab switches, the livestream) holds the last real reading.
import numpy as np
BAR = (468, 781, 336, 42)            # x, y, w, h in the 1920x1080 recording
SC = 3
pnl_segs = []
for sec in SECTIONS:
    mine = [x for x in segs if x["sec"] == sec["name"]]
    if sec["name"] == "find":
        d = sec["end"] - sec["start"]
        pnl_segs.append({"a": 11.7, "b": 12.6, "speed": 0.9 / d})
    else:
        pnl_segs += [{"a": x["a"], "b": x["b"], "speed": x["speed"]} for x in mine]
fc = [f"[0:v]trim={s['a']}:{s['b']},setpts=(PTS-STARTPTS)/{s['speed']},fps=30,crop={BAR[2]}:{BAR[3]}:{BAR[0]}:{BAR[1]}[p{i}]" for i, s in enumerate(pnl_segs)]
fc.append(f"{''.join(f'[p{i}]' for i in range(len(pnl_segs)))}concat=n={len(pnl_segs)}:v=1:a=0[out]")
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", SRC, "-filter_complex", ";".join(fc), "-map", "[out]", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                     capture_output=True, check=True).stdout
w, h = BAR[2], BAR[3]
fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)
tpl = subprocess.run(["ffmpeg", "-v", "error", "-ss", "216", "-i", SRC, "-frames:v", "1", "-vf", f"crop={w}:{h}:{BAR[0]}:{BAR[1]}",
                      "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
tpl = np.frombuffer(tpl, np.uint8).reshape(h, w, 3).astype(np.float32).mean(2)
diff = np.abs(fr.astype(np.float32).mean(3) - tpl).mean((1, 2))
valid = diff < 14
print(f"pnl bar: {len(fr)} frames, {valid.mean() * 100:.0f}% show the panel (diff min {diff.min():.1f} max {diff.max():.1f})")
out = fr.copy(); last = None
first_valid = int(np.argmax(valid))
for i in range(len(out)):
    if valid[i]: last = out[i]
    else: out[i] = last if last is not None else fr[first_valid]
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", "30", "-i", "-",
                        "-vf", f"scale={w * SC}:{h * SC}:flags=lanczos,unsharp=5:5:0.9", "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p",
                        os.path.join(PUB, "pnl.mp4")], stdin=subprocess.PIPE)
enc.stdin.write(out.tobytes()); enc.stdin.close(); enc.wait()
voice = os.path.join(PUB, "voice.wav")
if not os.path.exists(voice):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", SRC, "-af", VOICE_CHAIN + ",loudnorm=I=-15:TP=-1.5:LRA=9", "-ac", "1", "-ar", "48000", voice], check=True)

# ---- captions from the voice lines ----
caps = []
for v in voice_out:
    for w in words:
        if v["a"] - 0.12 <= w["s"] < v["b"] - 0.05:
            t0 = v["out"] + max(0, w["s"] - v["a"]); t1 = v["out"] + min(w["e"], v["b"]) - v["a"]
            txt = w["t"].strip(",.?")
            if txt: caps.append({"t": txt, "s": round(t0, 3), "e": round(max(t1, t0 + 0.1), 3)})

# ---- PnL ticker keyframes (output time -> SOL, %) ----
ticker = []
for sec in SECTIONS:
    if "fixed" in sec:
        sol, pct = sec["fixed"]
        ticker += [{"t": sec["start"], "sol": sol, "pct": pct}, {"t": sec["end"] - 0.01, "sol": sol, "pct": pct}]
        continue
    for x in [x for x in segs if x["sec"] == sec["name"]]:
        for k in range(5):
            f = k / 4
            sol, pct = pnl_at(x["a"] + (x["b"] - x["a"]) * f)
            ticker.append({"t": round(x["out"] + x["dur"] * f, 3), "sol": round(sol, 2), "pct": round(pct)})
ticker.sort(key=lambda x: x["t"])
print("pnl check 216s:", [round(v, 1) for v in pnl_at(216)], " 288s:", [round(v, 1) for v in pnl_at(288)])
S = {s["name"]: s for s in SECTIONS}
props = {
    "bg": "drafts/v2-hype/bg.mp4", "pnlVideo": "drafts/v2-hype/pnl.mp4", "voice": "drafts/v2-hype/voice.wav", "total": total,
    "voiceClips": voice_out, "words": caps, "ticker": ticker,
    "song": "music/deep-urban.mp3", "songStart": 24.7, "songVolume": 0.34,
    "ff": [{"s": S["ff1"]["start"], "e": S["ff1"]["end"], "speed": S["ff1"]["speed"]}, {"s": S["ff2"]["start"], "e": S["ff2"]["end"], "speed": S["ff2"]["speed"]},
           {"s": S["hold"]["start"], "e": S["hold"]["end"], "speed": S["hold"]["speed"]}],
    "pops": [
        {"s": S["find"]["end"] - 0.75, "text": "BOUGHT", "sub": "@ $6.8K MC", "color": "green", "sfx": "coins", "vol": 0.45},
        {"s": S["adds"]["start"] + 1.95, "text": "ADDED", "sub": "sent it 3x", "color": "green", "sfx": "money_coins_handling", "vol": 0.4},
        {"s": S["ff2"]["end"] - 0.6, "text": "BONDED", "sub": "@ $48.7K MC", "color": "yellow", "sfx": "notif_reveal", "vol": 0.3},
    ],
    "risers": [{"s": S["ff1"]["start"], "sfx": "rise_space_stutter", "vol": 0.22}, {"s": S["ff2"]["start"], "sfx": "rise_cinematic", "vol": 0.22}],
    "finale": {"s": S["finale"]["start"], "sol": 90.32, "pct": 991, "sfx": "money_drop", "vol": 0.4},
    "kicker": "DOLORES · GTA 6 LAUNCH · 3:21 AM",
}
json.dump(props, open(os.path.join(PUB, "props.json"), "w", encoding="utf8"), indent=1)
for s in SECTIONS: print(f"{s['name']:7s} {s['start']:6.2f}-{s['end']:6.2f}  x{s['speed']}")
print("total", total, "| captions:", " ".join(c["t"] for c in caps))
