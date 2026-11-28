"""GTA 6 video 1 — "pro" re-edit in orangie's style (same voice lines as gta6_v1.py).

Full-bleed 9:16: the 1920x1080 screen recording is used like a camera — every line gets 1-3
shots that pan across a 9:16 window of the screen, each cut lands with a punch-in zoom. On top:
giant keyword pop-ups, a few Twemoji icon pop-ups, thin lowercase captions, flashes/shake on the
big moments, and a handful of Mixkit sound effects — each used at most twice, none on the cuts.
usage: python gta6_v1_pro.py
"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "raw", "gta6 v1.mkv")
OUT = os.path.join(ROOT, "out", "GTA 6 video 1 - PRO EDIT.mp4")
BANNER = os.path.join(ROOT, "assets", "discord-banner-cut.png")
ICONS = os.path.join(ROOT, "assets", "icons")
SFX = os.path.join(ROOT, "assets", "sounds", "sfx")
FPS = 30
YEL, GRN, RED = "&H0000D4FF&", "&H0066E04D&", "&H004D4DFF&"   # ASS BGR

# where each sound's "hit" is inside its file (s) — measured; whooshes peak late, pops hit at once
SFX_HIT = {"whoosh_fast": 0.72, "whoosh_cine": 1.08, "impact_deep": 0.56, "pop_hard": 0.0, "pop_light": 0.0,
           "bass_hit": 0.06, "coins": 0.05, "money_drop": 0.1, "coin_prize": 0.0, "glitch": 0.0, "fail": 0.0, "level_done": 0.05}

# voice lines (start, end in the source) — the same clean takes as gta6_v1.py
LINES = [(0.00, 3.92), (4.62, 8.33), (8.84, 11.25), (11.42, 15.88), (16.10, 19.35), (20.00, 24.70),
         (34.60, 38.56), (75.05, 79.38), (64.12, 66.60), (66.95, 69.20), (97.08, 104.45)]
FIX = {68: "memecoins", 69: None}

# Shots per line: (share of the line, screen time, (x0, y0, h) -> (x1, y1) pan, fx)
# Window is h tall and h*9/16 wide on the 1920x1080 screen. fx: punch | shake | hl (watchlist box)
# Screen sections: pump.fun 138-147.6 | Trends 148-155.1 | Dacity 155.3-166.7 | DacityCoin 166.9-170.6
#                  DCY crash 170.8-173.8 | Axiom Pulse 174-190.3
SHOTS = [
    [(1.00, 148.6, (1050, 200, 880), (1080, 200), "punch")],     # Trends: the "gta" spike
    [(1.00, 155.6, (800, 0, 1080), (840, 0), "punch")],          # Dacity chart
    [(1.00, 152.3, (560, 40, 1000), (590, 40), "punch")],        # Trends: gta search + chart
    [(1.00, 139.0, (900, 0, 1080), (930, 0), "punch")],          # pump.fun Hot callouts
    [(1.00, 174.2, (470, 0, 1080), (470, 30), "punch")],         # Pulse: New Pairs
    [(1.00, 184.2, (940, 0, 1080), (940, 30), "punch")],         # Pulse: Final Stretch
    [(1.00, 166.9, (900, 60, 960), (940, 60), "punch", 0.92)],   # DacityCoin chart
    [(0.75, 170.85, (700, 0, 1080), (760, 0), "shake", 0.90),   # DCY crash
     (0.25, 177.6, (590, 0, 1080), (590, 0), "hl")],             # watchlist strip
    [(1.00, 178.7, (590, 0, 1080), (590, 0), "hl")],
    [(1.00, 181.2, (470, 40, 1000), (470, 70), "punch")],
    [(0.40, 143.0, (900, 0, 1080), (870, 0), "punch"),           # pump.fun
     (0.60, 160.0, (850, 0, 1080), (900, 0), "punch")],          # Dacity chart
]

# Giant keyword pop-ups: (line, word index it lands on, big text, label, colour, big size, seconds, sfx)
# Kept clean: 8 keywords, and only a few of them make a sound — each sound is used once.
KEYWORDS = [
    (0, 0, "GTA 6", "is almost here", YEL, 230, 1.1, None),   # first frame = the cover
    (0, 5, "15", "days until GTA 6", None, 340, 1.3, ("bass_hit", 0.8)),
    (1, 30, "ATTENTION", "= money", GRN, 150, 1.0, ("pop_light", 0.7)),
    (2, 36, "#1", "most anticipated game ever", None, 300, 1.3, ("pop_hard", 0.5)),
    (6, 99, "FIRST", "= the ones that run", GRN, 220, 1.3, None),
    (7, 209, "0", "where most coins end up", RED, 360, 1.6, ("glitch", 0.55)),
    (7, 231, "TODAY", "not on launch day", YEL, 220, 1.0, ("pop_hard", 0.5)),
    (10, 270, "PART 2", "how I'm preparing", YEL, 190, 1.8, ("bass_hit", 0.7)),
]
# Emoji pop-ups — only the 4 biggest moments: (line, word index, icon, x, y, size, seconds, sfx or None)
ICON_EVENTS = [
    (0, 0, "gamepad", 540, 470, 240, 1.1, ("impact_deep", 0.55)),
    (6, 110, "chart_up", 540, 760, 360, 0.85, ("coin_prize", 0.5)),   # on "traction", clear of the crash
    (7, 209, "skull", 830, 470, 230, 1.6, ("fail", 0.35)),
    (9, 191, "money_bag", 540, 760, 300, 1.0, ("money_drop", 0.6)),
]
EXTRA_SFX = [(0, 12, "coins", 0.45)]   # "biggest money window"
FLASHES = [(6, 110, "0x2ECC71"), (7, 209, "0xFF3B3B")]   # green on "traction", red on the crash


def ass_time(t):
    t = max(t, 0); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def main():
    words = json.load(open(os.path.join(HERE, "gta6v1.json")))
    starts, lens, t = [], [], 0.0
    for a, b in LINES:
        n = round((b - a) * FPS); starts.append(t); lens.append(n / FPS); t += n / FPS
    total = t

    def at(line, widx):  # output time of a word
        a, _ = LINES[line]
        return starts[line] + max(words[widx]["s"], a) - a

    args, f, vk, ak, sfx = ["-i", SRC, "-loop", "1", "-i", BANNER], [], [], [], []
    nin = 2

    # ---- video: shots
    for i, (a, b) in enumerate(LINES):
        n = round((b - a) * FPS); left = n
        for j, shot in enumerate(SHOTS[i]):
            share, vs, (x0, y0, h), (x1, y1), fx = shot[:5]
            speed = shot[5] if len(shot) > 5 else 1
            m = left if j == len(SHOTS[i]) - 1 else round(n * share); left -= m
            w = round(h * 9 / 16 / 2) * 2
            D = m / FPS
            if fx == "shake":
                zp = ("zoompan=z=1.06:x='iw/2-(iw/zoom/2)+16*sin(on*1.9)*exp(-on/18)':"
                      "y='ih/2-(ih/zoom/2)+12*cos(on*2.3)*exp(-on/18)'")
            elif fx == "punch":
                zp = "zoompan=z='if(lte(on,8),1.07-0.07*on/8,1)+0.0003*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
            else:
                zp = "zoompan=z=1:x=0:y=0"
            hl = "drawbox=x=12:y=292:w=1056:h=66:color=0xFFD400@1:t=7," if fx == "hl" else ""
            f.append(f"[0:v]trim={vs}:{vs + D * speed + 0.2:.3f},setpts=(PTS-STARTPTS)/{speed},fps={FPS},"
                     f"crop={w}:{h}:'{x0}+({x1}-{x0})*min(t/{D:.3f},1)':'{y0}+({y1}-{y0})*min(t/{D:.3f},1)',"
                     f"scale=1080:1920:flags=lanczos,setsar=1,{zp}:d=1:s=1080x1920:fps={FPS},{hl}"
                     f"trim=end_frame={m},setpts=PTS-STARTPTS[v{i}_{j}]")
            vk.append(f"[v{i}_{j}]")
        f.append(f"[0:a]atrim={a}:{a + n / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,"
                 f"afade=t=out:st={n / FPS - 0.02:.3f}:d=0.02[a{i}]")
        ak.append(f"[a{i}]")
    f.append("".join(vk) + f"concat=n={len(vk)}:v=1:a=0[cv]")

    # ---- flashes
    chain = "[cv]"
    for k, (li, wi, col) in enumerate(FLASHES):
        T = at(li, wi)
        f.append(f"{chain}drawbox=x=0:y=0:w=1080:h=1920:color={col}@0.32:t=fill:enable='between(t,{T:.3f},{T + 0.13:.3f})'[fl{k}]")
        chain = f"[fl{k}]"

    # ---- icon pop-ups (bounce in, drift up, shrink out)
    for k, (li, wi, icon, x, y, size, dur, snd) in enumerate(ICON_EVENTS):
        T = at(li, wi)
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{dur:.2f}", "-i", os.path.join(ICONS, icon + ".png")]
        S = size
        sc = (f"{S}*if(lt(t,0.12),0.4+0.85*t/0.12,if(lt(t,0.22),1.25-0.25*(t-0.12)/0.1,"
              f"if(gt(t,{dur - 0.14:.2f}),max(0.05,1-({dur:.2f}-0.14-t)*-7),1)))")
        f.append(f"[{nin}:v]format=rgba,scale=w='trunc({sc}/2)*2':h=-1:eval=frame,setpts=PTS+{T:.3f}/TB[ic{k}]")
        f.append(f"{chain}[ic{k}]overlay=x='{x}-w/2':y='{y}-h/2-40*(t-{T:.3f})':eof_action=pass:eval=frame[o{k}]")
        chain = f"[o{k}]"; nin += 1
        if snd: sfx.append((T, *snd))

    # ---- banner (smaller, in the safe area) + text layer
    f.append("[1:v]scale=460:-1,format=rgba[bn]")
    f.append(f"{chain}[bn]overlay=(W-w)/2:1452:shortest=1[t2]")
    f.append("[t2]subtitles=gta6_v1_pro.ass[vo]")

    # ---- captions: thin lowercase, 3-word chunks, current word yellow
    cw = []
    for i, (a, b) in enumerate(LINES):
        for k, w in enumerate(words):
            if not (w["e"] > a + 0.05 and w["s"] < b - 0.08): continue   # only words inside this take
            txt = FIX.get(k, w["w"]) if k in FIX else w["w"]
            if txt is None: continue
            cw.append(dict(t=txt, s=starts[i] + max(w["s"], a) - a, e=starts[i] + min(w["e"], b) - a))
    chunks, cur = [], []
    for w in cw:
        cur.append(w)
        if len(cur) == 3 or re.search(r"[.,?!]$", w["t"]): chunks.append(cur); cur = []
    if cur: chunks.append(cur)
    ev = []
    for ci, ch in enumerate(chunks):
        nxt = chunks[ci + 1][0]["s"] if ci + 1 < len(chunks) else total
        for wi, w in enumerate(ch):
            en = ch[wi + 1]["s"] if wi + 1 < len(ch) else min(nxt, w["e"] + 0.35)
            parts = [("{\\c" + YEL + "}" + re.sub(r"[.,!?]$", "", x["t"]).lower() + "{\\c&HFFFFFF&}") if wj == wi
                     else re.sub(r"[.,!?]$", "", x["t"]).lower() for wj, x in enumerate(ch)]
            ev.append(("Cap", w["s"], max(en, w["s"] + 0.05), " ".join(parts), (540, 1270)))

    # ---- keyword pop-ups (+ pop / hit sounds)
    for li, wi, big, label, col, size, dur, snd in KEYWORDS:
        T = at(li, wi)
        c = ("{\\c" + col + "}") if col else ""
        ev.append(("KW", T, T + dur, "{\\fad(0,120)\\fs%d\\fscx150\\fscy150\\t(0,130,\\fscx92\\fscy92)\\t(130,220,\\fscx100\\fscy100)}%s%s"
                   % (size, c, big), (540, 790)))
        ev.append(("KL", T + 0.08, T + dur, "{\\fad(80,120)}" + label, (540, 790 + size // 2 + 40)))
        if snd: sfx.append((T, *snd))
    for li, wi, snd, vol in EXTRA_SFX:
        sfx.append((at(li, wi), snd, vol))
    # no transition whooshes on the cuts (Angel: annoying) — cuts are silent

    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Segoe UI Semibold,64,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,0,0,1,5,3,5,40,40,0,1
Style: KW,Segoe UI Black,300,&H00FFFFFF,&H00FFFFFF,&H00000000,&H70000000,0,0,0,0,100,100,-4,0,1,12,10,5,20,20,0,1
Style: KL,Segoe UI Semibold,62,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,0,0,1,5,4,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    layer = {"Cap": 1, "KW": 3, "KL": 3}
    lines = [f"Dialogue: {layer[s]},{ass_time(a)},{ass_time(b)},{s},,0,0,0,,{{\\pos({p[0]},{p[1]})}}{txt}"
             for s, a, b, txt, p in ev]
    open(os.path.join(HERE, "gta6_v1_pro.ass"), "w", encoding="utf-8").write(head + "\n".join(lines) + "\n")

    # ---- audio: voice (normalised) + every sound effect, hit-aligned
    f.append("".join(ak) + f"concat=n={len(ak)}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[voice]")
    mix = ["[voice]"]
    for k, (T, snd, vol) in enumerate(sorted(sfx)):
        args += ["-i", os.path.join(SFX, snd + ".mp3")]
        st = T - SFX_HIT[snd]
        skip = max(0.0, -st); delay = int(max(0.0, st) * 1000)
        f.append(f"[{nin}:a]atrim=start={skip:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume={vol},"
                 f"adelay={delay}|{delay}[s{k}]")
        mix.append(f"[s{k}]"); nin += 1
    f.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,alimiter=limit=0.95[ao]")

    graph = os.path.join(HERE, "gta6_v1_pro.filter")
    open(graph, "w").write(";\n".join(f))
    print(f"{len(LINES)} lines, {len(vk)} shots, {len(ICON_EVENTS)} icons, {len(KEYWORDS)} keywords, {len(sfx)} sfx -> {total:.1f}s")
    subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", *args, "-/filter_complex", graph,
                    "-map", "[vo]", "-map", "[ao]", "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "medium",
                    "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT],
                   check=True, cwd=HERE)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
