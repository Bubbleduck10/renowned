"""GTA 6 video 2 — "4 things to do before GTA 6", same finished style as gta6_v1_pro.py.

Voice was recorded first, screen after, in one clip ("gta6 v2.mkv"). Clean takes are cut out of
the voice half (no promises/guarantees, no side notes), and grouped: each group is one held,
slowly drifting shot of a screen section, so the picture only cuts when the topic changes.
Keyword pop-ups, a few emoji pop-ups (incl. the dog/cat/currency ones Angel asked for), the
IcyFusion code pop-up, thin captions, the True Trading banner, sparse non-repeating SFX.
usage: python gta6_v2_pro.py
"""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "raw", "gta6 v2.mkv")
OUT = os.path.join(ROOT, "out", "GTA 6 video 2 - PRO EDIT.mp4")
BANNER = os.path.join(ROOT, "assets", "discord-banner-cut.png")
ICONS = os.path.join(ROOT, "assets", "icons")
SFX = os.path.join(ROOT, "assets", "sounds", "sfx")
FPS = 30
YEL, GRN, RED = "&H0000D4FF&", "&H0066E04D&", "&H004D4DFF&"
SFX_HIT = {"impact_deep": 0.56, "pop_hard": 0.0, "pop_light": 0.0, "bass_hit": 0.06, "coins": 0.05,
           "coin_prize": 0.0, "money_drop": 0.1, "glitch": 0.0}

# Clean voice takes (start, end) in the source
SEGS = [
    (0.93, 6.36),     # 0  hook: if you do these four things ... 99% of people in memecoins
    (7.53, 8.66),     # 1  step one is very simple
    (11.18, 15.58),   # 2  get started today ... biggest opportunity
    (19.27, 22.56),   # 3  when the hype hits, every second counts. you don't want to be verifying your email
    (26.47, 29.30),   # 4  when everything GTA 6 related starts coming out
    (29.58, 30.66),   # 5  so make sure you sign up
    (31.07, 31.64),   # 6  link in the bio
    (39.67, 41.36),   # 7  step 2 is also very simple
    (44.82, 46.18),   # 8  start using a twitter tracker
    (47.45, 49.28),   # 9  put rockstar games on there
    (49.28, 52.10),   # 10 put wallets that you see buying these GTA 6 coins
    (57.05, 63.12),   # 11 start tracking all of that ... the day of, yes you are going to take some losses
    (69.70, 71.40),   # 12 step three and the most important step is
    (72.38, 77.14),   # 13 getting an understanding of GTA 6 ... characters, the city
    (77.14, 77.86),   # 14 the potential
    (78.32, 79.68),   # 15 currencies in the game
    (80.19, 80.58),   # 16 pets
    (80.92, 81.97),   # 17 dogs, cats
    (82.80, 85.22),   # 18 anything meme related, anything currency related
    (87.72, 89.52),   # 19 start studying and understanding that today
    (99.34, 102.30),  # 20 step four and the final step is start risking what you are willing to lose
    (103.46, 105.06), # 21 then you can start spreading your money out
    (105.43, 108.62), # 22 like the saying goes, put eggs in as many baskets as you can
    (115.60, 120.32), # 23 the links in the bio ... my filters, my tracker list, my extensions, literally everything
    (122.40, 124.00), # 24 join the discord, everything's in there
]
FIX = {20: "memecoins.", 21: None, 252: None, 233: "GTA 6", 318: "put", 108: "pump.fun", 109: None}

# Shot groups: (first seg, last seg, screen start, (x0, y0, h) -> (x1, y1))
# Screen sections: Pulse 131.5-150.3 | pump.fun 151.5-162.8 | Dacity 164-179.5 | DacityCoin 183-209
# The Twitter tracker runs down the left of every section (x 0-460) — step 2 zooms into it.
GROUPS = [
    (0, 0, 131.5, (470, 0, 1080), (470, 30)),     # Pulse: New Pairs
    (1, 2, 151.5, (900, 0, 1080), (930, 0)),      # pump.fun Hot callouts
    (3, 4, 137.0, (940, 0, 1080), (940, 30)),     # Pulse: Final Stretch
    (5, 6, 157.2, (470, 0, 1080), (490, 0)),      # pump.fun positions (code pop-up)
    (7, 8, 143.5, (0, 60, 960), (0, 90)),         # Twitter tracker (zoomed)
    (9, 11, 164.0, (0, 60, 960), (0, 100)),       # Twitter tracker (zoomed)
    (12, 19, 183.0, (850, 0, 1080), (900, 0)),    # DacityCoin chart
    (20, 22, 197.5, (1100, 60, 960), (1140, 60)), # DacityCoin chart, tighter
    (23, 24, 144.0, (1300, 0, 1080), (1300, 30)), # Pulse: Migrated
]

# (seg, word index, big, label, colour, size, seconds, sfx)
KEYWORDS = [
    (0, 4, "4", "things to do before GTA 6", YEL, 360, 1.4, ("bass_hit", 0.8)),
    (0, 15, "99%", "of people in memecoins", None, 260, 1.2, None),
    (1, 23, "#1", "set up now", None, 300, 1.3, ("pop_hard", 0.5)),
    (7, 116, "#2", "track the source", None, 300, 1.3, ("pop_light", 0.8)),
    (12, 222, "#3", "study the game", None, 300, 1.3, ("pop_hard", 0.5)),
    (20, 286, "#4", "only risk what you can lose", RED, 300, 1.6, ("bass_hit", 0.7)),
    (23, 357, "FREE", "filters + tracker list", GRN, 260, 1.6, ("coin_prize", 0.5)),
]
# code pop-up on "sign up": (seg, word, text, seconds)
CODE = (5, 89, "SIGN UP WITH CODE\\N{\\fs96}IcyFusion", 1.6, ("pop_light", 0.8))  # "sign up, link in the bio" — ends before #2
# (seg, word, icon, x, y, size, seconds, sfx)
ICON_EVENTS = [
    (0, 8, "gamepad", 540, 470, 240, 1.0, ("impact_deep", 0.55)),
    (9, 148, "eyes", 820, 560, 220, 1.2, None),
    (15, 245, "money_wings", 540, 560, 280, 1.2, ("coins", 0.45)),
    (17, 250, "dog", 330, 600, 260, 1.4, ("pop_light", 0.7)),
    (17, 251, "cat", 750, 600, 260, 1.2, None),
    (21, 312, "money_bag", 540, 640, 280, 1.2, ("money_drop", 0.6)),
]


def ass_time(t):
    t = max(t, 0); return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def main():
    words = json.load(open(os.path.join(HERE, "gta6v2.json")))
    starts, lens, t = [], [], 0.0
    for a, b in SEGS:
        n = round((b - a) * FPS); starts.append(t); lens.append(n / FPS); t += n / FPS
    total = t

    def at(seg, widx):
        a, b = SEGS[seg]
        return starts[seg] + min(max(words[widx]["s"], a), b) - a

    args, f, vk, ak, sfx = ["-i", SRC, "-loop", "1", "-i", BANNER], [], [], [], []
    nin = 2

    # ---- video: one held shot per group (source runs continuously across its segments)
    for g, (s0, s1, vs, (x0, y0, h), (x1, y1)) in enumerate(GROUPS):
        m = sum(round((SEGS[k][1] - SEGS[k][0]) * FPS) for k in range(s0, s1 + 1))
        D = m / FPS; w = round(h * 9 / 16 / 2) * 2
        f.append(f"[0:v]trim={vs}:{vs + D + 0.2:.3f},setpts=PTS-STARTPTS,fps={FPS},"
                 f"crop={w}:{h}:'{x0}+({x1}-{x0})*min(t/{D:.3f},1)':'{y0}+({y1}-{y0})*min(t/{D:.3f},1)',"
                 f"scale=1080:1920:flags=lanczos,setsar=1,"
                 f"zoompan=z='if(lte(on,8),1.07-0.07*on/8,1)+0.0003*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
                 f":d=1:s=1080x1920:fps={FPS},trim=end_frame={m},setpts=PTS-STARTPTS[v{g}]")
        vk.append(f"[v{g}]")
    f.append("".join(vk) + f"concat=n={len(vk)}:v=1:a=0[cv]")
    for i, (a, b) in enumerate(SEGS):
        n = round((b - a) * FPS)
        f.append(f"[0:a]atrim={a}:{a + n / FPS},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,"
                 f"afade=t=out:st={n / FPS - 0.02:.3f}:d=0.02[a{i}]")
        ak.append(f"[a{i}]")

    # ---- emoji pop-ups
    chain = "[cv]"
    for k, (si, wi, icon, x, y, size, dur, snd) in enumerate(ICON_EVENTS):
        T = at(si, wi)
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{dur:.2f}", "-i", os.path.join(ICONS, icon + ".png")]
        sc = (f"{size}*if(lt(t,0.12),0.4+0.85*t/0.12,if(lt(t,0.22),1.25-0.25*(t-0.12)/0.1,"
              f"if(gt(t,{dur - 0.14:.2f}),max(0.05,1-({dur:.2f}-0.14-t)*-7),1)))")
        f.append(f"[{nin}:v]format=rgba,scale=w='trunc({sc}/2)*2':h=-1:eval=frame,setpts=PTS+{T:.3f}/TB[ic{k}]")
        f.append(f"{chain}[ic{k}]overlay=x='{x}-w/2':y='{y}-h/2-40*(t-{T:.3f})':eof_action=pass:eval=frame[o{k}]")
        chain = f"[o{k}]"; nin += 1
        if snd: sfx.append((T, *snd))
    f.append("[1:v]scale=460:-1,format=rgba[bn]")
    f.append(f"{chain}[bn]overlay=(W-w)/2:1452:shortest=1[t2]")
    f.append("[t2]subtitles=gta6_v2_pro.ass[vo]")

    # ---- captions (only words inside each take)
    cw = []
    for i, (a, b) in enumerate(SEGS):
        for k, w in enumerate(words):
            if not (w["e"] > a + 0.05 and w["s"] < b - 0.08): continue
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

    for si, wi, big, label, col, size, dur, snd in KEYWORDS:
        T = at(si, wi)
        c = ("{\\c" + col + "}") if col else ""
        ev.append(("KW", T, T + dur, "{\\fad(0,120)\\fs%d\\fscx150\\fscy150\\t(0,130,\\fscx92\\fscy92)\\t(130,220,\\fscx100\\fscy100)}%s%s"
                   % (size, c, big), (540, 790)))
        ev.append(("KL", T + 0.08, T + dur, "{\\fad(80,120)}" + label, (540, 790 + size // 2 + 40)))
        if snd: sfx.append((T, *snd))
    si, wi, txt, dur, snd = CODE
    T = at(si, wi)
    ev.append(("Code", T, T + dur, "{\\fad(0,150)\\fscx120\\fscy120\\t(0,140,\\fscx100\\fscy100)}" + txt, (540, 820)))
    sfx.append((T, *snd))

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
Style: Code,Segoe UI Black,60,&H00000000,&H00000000,{YEL[:-1]},{YEL[:-1]},0,0,0,0,100,100,0,0,3,24,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    layer = {"Cap": 1, "KW": 3, "KL": 3, "Code": 3}
    lines = [f"Dialogue: {layer[s]},{ass_time(a)},{ass_time(b)},{s},,0,0,0,,{{\\pos({p[0]},{p[1]})}}{txt}"
             for s, a, b, txt, p in ev]
    open(os.path.join(HERE, "gta6_v2_pro.ass"), "w", encoding="utf-8").write(head + "\n".join(lines) + "\n")

    f.append("".join(ak) + f"concat=n={len(ak)}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[voice]")
    mix = ["[voice]"]
    for k, (T, snd, vol) in enumerate(sorted(sfx)):
        args += ["-i", os.path.join(SFX, snd + ".mp3")]
        st = T - SFX_HIT[snd]; skip = max(0.0, -st); delay = int(max(0.0, st) * 1000)
        f.append(f"[{nin}:a]atrim=start={skip:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume={vol},"
                 f"adelay={delay}|{delay}[s{k}]")
        mix.append(f"[s{k}]"); nin += 1
    f.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,alimiter=limit=0.95[ao]")

    graph = os.path.join(HERE, "gta6_v2_pro.filter")
    open(graph, "w").write(";\n".join(f))
    print(f"{len(SEGS)} takes, {len(GROUPS)} shots, {len(ICON_EVENTS)} icons, {len(KEYWORDS)} keywords, {len(sfx)} sfx -> {total:.1f}s")
    subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", *args, "-/filter_complex", graph,
                    "-map", "[vo]", "-map", "[ao]", "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "medium",
                    "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT],
                   check=True, cwd=HERE)
    print("wrote", OUT)


if __name__ == "__main__":
    main()
