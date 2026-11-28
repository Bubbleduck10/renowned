"""GTA 6 video 1 — voice recorded first, screen recorded after, in one clip ("gta6 v1.mkv").

Voice lines are picked out of the first half (clean takes only), and each line gets the
screen section that fits it from the second half. Layout matches edit.py: header text on top,
1080x840 video box, word captions, True Trading banner — all clear of TikTok's UI zones.
usage: python gta6_v1.py
"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "raw", "gta6 v1.mkv")
OUT = os.path.join(ROOT, "out", "GTA 6 video 1 - EDIT.mp4")
BANNER = os.path.join(ROOT, "assets", "discord-banner-cut.png")
YEL = "&H0000D4FF&"
FPS = 30
VID_Y, VID_H = 430, 840

# crops of the 1920x1080 screen (x, y, w, h) — all 1080:840 so they fill the video box
CROPS = {
    "trends":    (600, 170, 1160, 902),   # Google Trends "gta" spike
    "pumpfun":   (470, 80, 1150, 894),    # pump.fun positions + Hot callouts
    "chart":     (490, 120, 1150, 894),   # Axiom coin chart
    "pulse":     (470, 150, 1150, 894),   # Axiom Pulse: New Pairs + Final Stretch
    "watchlist": (520, 140, 620, 482),    # zoom on the starred-coin watchlist strip under the Axiom nav
}

# yellow box around the watchlist strip (in the zoomed 1080x840 frame)
HILITE = {"watchlist": "drawbox=x=120:y=50:w=950:h=60:color=0xFFD400@1:t=6,"}

# (voice start, voice end, [(screen start, crop, share of the line, speed)], line)
LINES = [
    (0.00, 3.92,   [(149.0, "trends", 1, 1)],                         "hook"),
    (4.62, 8.33,   [(155.4, "chart", 1, 1)],                          "money follows the attention"),
    (8.84, 11.25,  [(151.6, "trends", 1, 1)],                         "most anticipated game"),
    (11.42, 15.88, [(139.0, "pumpfun", 1, 1)],                        "searching, posting, streaming"),
    (16.10, 19.35, [(174.2, "pulse", 1, 1)],                          "every big moment -> memecoins"),
    (20.00, 24.70, [(184.2, "pulse", 1, 1)],                          "coins for the game, characters"),
    (34.60, 38.56, [(166.9, "chart", 1, 0.95)],                       "first real coins go the highest"),
    (75.05, 79.38, [(170.78, "chart", 0.75, 0.94), (177.6, "watchlist", 0.25, 1)], "not launch day -> starting today"),
    (64.12, 66.60, [(178.7, "watchlist", 1, 1)],                      "watchlists"),
    (66.95, 69.20, [(181.2, "watchlist", 1, 1)],                      "setting up buys, good entry"),
    (97.08, 104.45, [(139.0, "pumpfun", 0.42, 1), (159.6, "chart", 0.58, 1)], "CTA: next video"),
]
FIX = {68: "memecoins", 69: None}  # "meme coins"

# header text: (line index, tag, sub) — line 0 uses the big hook instead
HOOK = r"GTA 6 DROPS IN{\c" + YEL + r"}\N15 DAYS{\c&HFFFFFF&}"
SECTIONS = [(1, "#1", "Attention = money"),
            (4, "#2", "Every big moment\\N= a memecoin"),
            (7, "#3", "Prepare,\\Ndon't react"),
            (10, "PART 2", "How I'm preparing")]
POPUPS = [(7, 0.0, 0.75, "MOST GO TO ZERO"),          # over the DCY crash: (line, from, to as share of line)
          (8, 0.0, 1.0, "START YOUR WATCHLIST NOW")]


def ass_time(t):
    t = max(t, 0); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def main():
    words = json.load(open(os.path.join(HERE, "gta6v1.json")))
    # output timeline: each line's frame-exact length
    starts, lens, t = [], [], 0.0
    for a, b, _, _ in LINES:
        n = round((b - a) * FPS)
        starts.append(t); lens.append(n / FPS); t += n / FPS
    total = t
    print(f"{len(LINES)} lines -> {total:.1f}s")

    # ---- ffmpeg graph
    args, f, vk, ak = ["-i", SRC], [], [], []
    for i, (a, b, pieces, _) in enumerate(LINES):
        n = round((b - a) * FPS)
        f.append(f"[0:a]atrim={a}:{a + n / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,"
                 f"afade=t=out:st={n / FPS - 0.02:.3f}:d=0.02[a{i}]")
        ak.append(f"[a{i}]")
        left = n
        for j, (vs, crop, share, speed) in enumerate(pieces):
            m = left if j == len(pieces) - 1 else round(n * share)
            left -= m
            x, y, w, h = CROPS[crop]
            src_len = m / FPS * speed + 0.2
            f.append(f"[0:v]trim={vs}:{vs + src_len:.3f},setpts=(PTS-STARTPTS)/{speed},fps={FPS},"
                     f"crop={w}:{h}:{x}:{y},scale=1080:{VID_H}:flags=lanczos,setsar=1,{HILITE.get(crop, '')}"
                     f"trim=end_frame={m},setpts=PTS-STARTPTS[v{i}_{j}]")
            vk.append(f"[v{i}_{j}]")
    f.append("".join(vk) + f"concat=n={len(vk)}:v=1:a=0[cv]")
    f.append("".join(ak) + f"concat=n={len(ak)}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[ao]")
    f.append(f"color=c=0x0b0b10:s=1080x1920:r={FPS}:d={total:.3f}[bg]")
    f.append(f"[bg][cv]overlay=0:{VID_Y}:shortest=1[t1]")
    f.append("[1:v]scale=600:-1,format=rgba[bn]")
    f.append("[t1][bn]overlay=(W-w)/2:1388:shortest=1[t2]")
    f.append(f"[t2]drawbox=x=0:y={VID_Y - 4}:w=1080:h=4:color=0xFFD400@1:t=fill,"
             f"drawbox=x=0:y={VID_Y + VID_H}:w=1080:h=4:color=0xFFD400@1:t=fill,subtitles=gta6_v1.ass[vo]")
    args += ["-loop", "1", "-i", BANNER]

    # ---- captions: words inside each kept voice line, remapped onto the output timeline
    cw = []
    for i, (a, b, _, _) in enumerate(LINES):
        for k, w in enumerate(words):
            txt = FIX.get(k, w["w"]) if k in FIX else w["w"]
            if txt is None: continue
            s = max(w["s"], a)
            if not (a - 0.05 <= s < b - 0.08): continue
            cw.append(dict(t=txt, s=starts[i] + s - a, e=starts[i] + min(w["e"], b) - a))
    chunks, cur = [], []
    for w in cw:
        cur.append(w)
        if len(cur) == 3 or re.search(r"[.,?!]$", w["t"]):
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    ev = []
    pop = r"{\fscx85\fscy85\t(0,120,\fscx100\fscy100)}"
    for ci, ch in enumerate(chunks):
        nxt = chunks[ci + 1][0]["s"] if ci + 1 < len(chunks) else total
        for wi, w in enumerate(ch):
            en = ch[wi + 1]["s"] if wi + 1 < len(ch) else min(nxt, w["e"] + 0.35)
            parts = [("{\\c" + YEL + "}" + re.sub(r"[.,!?]$", "", x["t"]).upper() + "{\\c&HFFFFFF&}") if wj == wi
                     else re.sub(r"[.,!?]$", "", x["t"]).upper() for wj, x in enumerate(ch)]
            ev.append(("Cap", w["s"], max(en, w["s"] + 0.05), " ".join(parts)))
    ev.append(("Hook", 0, starts[SECTIONS[0][0]], pop + HOOK))
    for k, (li, tag, sub) in enumerate(SECTIONS):
        t1 = starts[SECTIONS[k + 1][0]] if k + 1 < len(SECTIONS) else total
        ev.append(("Tag", starts[li], t1, pop + tag))
        ev.append(("Sub", starts[li], t1, pop + sub))
    for li, fa, fb, txt in POPUPS:
        ev.append(("Code", starts[li] + lens[li] * fa, starts[li] + lens[li] * fb, pop + txt))
    pos = {"Cap": (540, 1332), "Hook": (540, 290), "Tag": (540, 175), "Sub": (540, 325), "Code": (540, 1150)}
    layer = {"Cap": 1, "Hook": 2, "Tag": 2, "Sub": 2, "Code": 3}
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,0,0,1,6,3,5,40,40,0,1
Style: Hook,Arial Black,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,0,0,1,0,4,5,40,40,0,1
Style: Tag,Arial Black,54,&H00000000,&H00000000,{YEL[:-1]},{YEL[:-1]},0,0,0,0,100,100,2,0,3,14,0,5,40,40,0,1
Style: Sub,Arial Black,70,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,0,0,1,0,4,5,40,40,0,1
Style: Code,Arial Black,62,&H00000000,&H00000000,{YEL[:-1]},{YEL[:-1]},0,0,0,0,100,100,0,0,3,20,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [f"Dialogue: {layer[s]},{ass_time(a)},{ass_time(b)},{s},,0,0,0,,{{\\pos({pos[s][0]},{pos[s][1]})}}{txt}"
             for s, a, b, txt in ev]
    open(os.path.join(HERE, "gta6_v1.ass"), "w", encoding="utf-8").write(head + "\n".join(lines) + "\n")

    graph = os.path.join(HERE, "gta6_v1.filter")
    open(graph, "w").write(";\n".join(f))
    subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", *args, "-/filter_complex", graph,
                    "-map", "[vo]", "-map", "[ao]", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT],
                   check=True, cwd=HERE)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
