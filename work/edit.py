"""Cut dead air + fillers, reframe 16:9 screen recording to 9:16, burn hook/section headers + word captions.
usage: python edit.py <config name>   (configs below)"""
import json, re, subprocess, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
YEL = "&H0000D4FF&"  # #FFD400 in ASS BGR

CONFIGS = {
    "mistakes": dict(
        src="raw/3 mistakes you make trading memecoins.mkv",
        out="out/3 mistakes keeping you broke - EDIT.mp4",
        start=0.66, end=100.62,
        cut_words=[78, 197, 209, 247, 294, 295, 303, 327],
        cut_ranges=[],
        fix={10: "memecoins.", 11: None, 210: "70-80%", 211: None, 212: None,
             248: "80%", 249: None, 312: "over time"},
        hook=r"3 MISTAKES{\c&HFFFFFF&}\NKEEPING YOU {\c" + YEL + r"}BROKE{\c&HFFFFFF&}\NIN MEMECOINS",
        sections=[(12, "MISTAKE #1", "Trading on other\\Npeople's conviction"),
                  (149, "MISTAKE #2", "Gambling on\\Ninteractions"),
                  (257, "MISTAKE #3", "Not putting in\\Nthe screen time")],
        cta="FOLLOW FOR DAILY TRENCH TIPS",
        zoom_from_word=None,
    ),
    "edge": dict(
        src="raw/A Edge you can use to get better at trading.mkv",
        out="out/The edge top traders hide - EDIT.mp4",
        start=0.55, end=73.62,
        cut_words=[70, 79, 80, 100],
        cut_ranges=[(9.62, 12.66), (20.75, 32.62)],
        fix={4: "99%", 5: None, 9: "memecoin", 10: None, 103: "ChatGPT", 136: "Axiom,",
             150: "pump.fun.", 151: None, 152: "I", 153: "made", 158: "Brave",
             170: "pump.fun", 171: None, 192: "who", 193: None, 194: "devved", 196: "coin,",
             200: "off-chain", 201: None, 208: "add-on", 209: None},
        hook=r"THE EDGE {\c" + YEL + r"}99%{\c&HFFFFFF&} OF\NTOP TRADERS USE\NBUT WON'T TELL YOU",
        sections=[(18, "THE EDGE", "AI tools you\\Nbuild yourself"),
                  (118, "TOOL #1", "Dev profile\\Non hover")],
        cta="WANT THE CLAUDE TUTORIAL?\\NCOMMENT \"AI\"",
        zoom_from_word=133,
    ),
    "pumpfun": dict(
        src="raw/pumpfun setup.mkv",
        out="out/pump.fun setup in 2 minutes - EDIT.mp4",
        start=0.0, end=59.4,
        # retake: "All you do, make an account and link your, link your..." -> keep the second take
        cut_words=[], cut_ranges=[(22.0, 28.55)],
        retime={92: 28.58},  # whisper stretched "all" back over the pause before the retake
        fix={3: "memecoin?", 4: None, 48: "memecoins", 49: None, 65: "pump.fun", 66: None,
             92: "All", 176: "memecoins", 177: None},
        hook=r"YOUR FIRST\N{\c" + YEL + r"}MEMECOIN{\c&HFFFFFF&} IN\N2 MINUTES",
        sections=[(18, "THE QUESTION", "Fastest way to start\\Ntrading memecoins?"),
                  (57, "THE ANSWER", "The pump.fun\\Nterminal"),
                  (92, "STEP 1", "Make an account"),
                  (108, "STEP 2", "Deposit"),
                  (116, "STEP 3", "Everything on\\None screen"),
                  (186, "FREE IN THE DISCORD", "Axiom filters +\\NTwitter tracker")],
        # referral code pops up on the sign-up step, and again as the end CTA
        popups=[(96, 115, "SIGN UP WITH MY CODE\\N{\\fs92}IcyFusion")],
        cta="PUMP.FUN CODE: IcyFusion",
        wide=(470, 80, 1080, 840),  # pump.fun terminal: Your positions + Hot callouts
        zoom_from_word=None,
    ),
}

# Layout keeps everything inside TikTok's visible area: the bottom ~320px is covered by
# username/caption/music and the right edge by the like/comment/share column.
VID_Y, VID_H = 430, 840       # 1080x840 video box
WIDE = (0, 80, 1080, 840)     # x, y, w, h crop for the overview (1:1, New Pairs + Final Stretch)
ZOOM = (1228, 180, 692, 538)  # Migrated column, where the dev-profile hover pops up
BANNER = os.path.join(ROOT, "assets", "discord-banner-cut.png")  # True Trading Discord promo, on screen the whole time
BANNER_W, BANNER_Y = 600, 1388


def silences(src, noise="-38dB", d=0.25):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f"silencedetect=noise={noise}:d={d}",
                        "-f", "null", "-"], capture_output=True, text=True)
    ts = [float(x) for x in re.findall(r"silence_(?:start|end): ([0-9.]+)", r.stderr)]
    return list(zip(ts[0::2], ts[1::2]))


def subtract(segs, a, b):
    out = []
    for s, e in segs:
        if b <= s or a >= e:
            out.append((s, e)); continue
        if s < a: out.append((s, a))
        if b < e: out.append((b, e))
    return out


def ass_time(t):
    t = max(t, 0); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def main(name):
    c = CONFIGS[name]
    src = os.path.join(ROOT, c["src"])
    words = json.load(open(os.path.join(HERE, name + ".json")))
    for i, t in c.get("retime", {}).items():
        words[i]["s"] = t

    # 1. keep-list: whole span minus dead air minus filler words/false starts
    keep = [(c["start"], c["end"])]
    for s, e in silences(src):
        if e - s >= 0.25:
            keep = subtract(keep, s + 0.09, e - 0.09)
    for i in c["cut_words"]:
        keep = subtract(keep, words[i]["s"], words[i]["e"])
    for a, b in c["cut_ranges"]:
        keep = subtract(keep, a, b)
    keep = [(round(s, 3), round(e, 3)) for s, e in keep if e - s >= 0.08]

    def out_t(t):
        acc = 0.0
        for s, e in keep:
            if t >= e: acc += e - s
            elif t >= s: return acc + (t - s)
            else: return acc
        return acc

    def kept(t):
        return any(s <= t < e for s, e in keep)

    total = sum(e - s for s, e in keep)
    print(f"{name}: {len(keep)} segments, {c['end']-c['start']:.1f}s -> {total:.1f}s")

    # 2. caption words (fixed text, only words that survived the cut)
    cw = []
    for i, w in enumerate(words):
        txt = c["fix"].get(i, w["w"]) if i in c["fix"] else w["w"]
        if txt is None or i in c["cut_words"]: continue
        ws = max(w["s"], c["start"])  # whisper often stretches a word's start back over leading silence
        mid = (ws + min(w["e"], ws + 0.4)) / 2
        if not kept(mid) and not kept(ws + 0.02): continue
        cw.append(dict(t=txt, s=out_t(max(w["s"], c["start"])), e=out_t(min(w["e"], c["end"]))))
    # chunk into <=3 words, break after punctuation
    chunks, cur = [], []
    for w in cw:
        cur.append(w)
        if len(cur) == 3 or re.search(r"[.,?!]$", w["t"]):
            chunks.append(cur); cur = []
    if cur: chunks.append(cur)

    ev = []
    for ci, ch in enumerate(chunks):
        nxt = chunks[ci + 1][0]["s"] if ci + 1 < len(chunks) else total
        for wi, w in enumerate(ch):
            st = w["s"]
            en = ch[wi + 1]["s"] if wi + 1 < len(ch) else min(nxt, w["e"] + 0.35)
            if en - st < 0.05: en = st + 0.05
            parts = []
            for wj, x in enumerate(ch):
                t = re.sub(r"[.,!?]$", "", x["t"]).upper()
                parts.append("{\\c" + YEL + "}" + t + "{\\c&HFFFFFF&}" if wj == wi else t)
            ev.append(f"Dialogue: 1,{ass_time(st)},{ass_time(en)},Cap,,0,0,0,,{' '.join(parts)}")

    # 3. hook + section headers
    sec_t = [(out_t(words[i]["s"]), tag, sub) for i, tag, sub in c["sections"]]
    pop = r"{\fscx85\fscy85\t(0,120,\fscx100\fscy100)}"
    ev.append(f"Dialogue: 2,{ass_time(0)},{ass_time(sec_t[0][0])},Hook,,0,0,0,,{pop}{c['hook']}")
    for k, (t0, tag, sub) in enumerate(sec_t):
        t1 = sec_t[k + 1][0] if k + 1 < len(sec_t) else total
        ev.append(f"Dialogue: 2,{ass_time(t0)},{ass_time(t1)},Tag,,0,0,0,,{pop}{tag}")
        ev.append(f"Dialogue: 2,{ass_time(t0)},{ass_time(t1)},Sub,,0,0,0,,{pop}{sub}")
    for a, b, txt in c.get("popups", []):
        ev.append(f"Dialogue: 3,{ass_time(out_t(words[a]['s']))},{ass_time(out_t(words[b]['e']))},Code,,0,0,0,,{pop}{txt}")
    ev.append(f"Dialogue: 3,{ass_time(total-3.0)},{ass_time(total)},Cta,,0,0,0,,{pop}{c['cta']}")

    ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Arial Black,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,0,0,1,6,3,5,40,40,0,1
Style: Hook,Arial Black,86,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,0,0,1,0,4,5,40,40,0,1
Style: Tag,Arial Black,54,&H00000000,&H00000000,{YEL[:-1]},{YEL[:-1]},0,0,0,0,100,100,2,0,3,14,0,5,40,40,0,1
Style: Sub,Arial Black,70,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,0,0,1,0,4,5,40,40,0,1
Style: Code,Arial Black,56,&H00000000,&H00000000,{YEL[:-1]},{YEL[:-1]},0,0,0,0,100,100,0,0,3,22,0,5,40,40,0,1
Style: Cta,Arial Black,58,&H00000000,&H00000000,{YEL[:-1]},{YEL[:-1]},0,0,0,0,100,100,0,0,3,18,0,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    # positions
    pos = {"Cap": "{\\pos(540,1332)}", "Hook": "{\\pos(540,290)}", "Tag": "{\\pos(540,175)}",
           "Sub": "{\\pos(540,325)}", "Cta": "{\\pos(540,1190)}", "Code": "{\\pos(540,1110)}"}
    lines = []
    for e in ev:
        st = e.split(",")[3]
        head, text = e.rsplit(",,", 1)
        lines.append(f"{head},,{pos[st]}{text}")
    ass_path = os.path.join(HERE, name + ".ass")
    open(ass_path, "w", encoding="utf-8").write(ass + "\n".join(lines) + "\n")

    # 4. ffmpeg graph: trim+concat each kept segment (exact A/V sync), reframe, overlay, burn subs
    f = []
    for k, (s, e) in enumerate(keep):
        f.append(f"[0:v]trim={s}:{e},setpts=PTS-STARTPTS[v{k}];[0:a]atrim={s}:{e},asetpts=PTS-STARTPTS,"
                 f"afade=t=in:d=0.01,afade=t=out:st={max(e-s-0.012,0)}:d=0.012[a{k}]")
    f.append("".join(f"[v{k}][a{k}]" for k in range(len(keep))) + f"concat=n={len(keep)}:v=1:a=1[cv][ca]")
    f.append(f"[cv]fps=30,split[p1][p2]")
    wx, wy, ww, wh = c.get("wide", WIDE)
    f.append(f"[p1]crop={ww}:{wh}:{wx}:{wy},scale=1080:{VID_H}:flags=lanczos[wide]")
    zx, zy, zw, zh = ZOOM
    f.append(f"[p2]crop={zw}:{zh}:{zx}:{zy},scale=1080:{VID_H}:flags=lanczos[zoom]")
    f.append(f"[1:v]scale={BANNER_W}:-1:flags=lanczos,format=rgba[banner]")
    f.append(f"color=c=0x0b0b10:s=1080x1920:r=30:d={total:.3f}[bg]")
    f.append(f"[bg][wide]overlay=0:{VID_Y}:shortest=1[t1]")
    if c["zoom_from_word"] is not None:
        zt = out_t(words[c["zoom_from_word"]]["s"])
        f.append(f"[t1][zoom]overlay=0:{VID_Y}:enable='gte(t,{zt:.3f})'[t2]")
    else:
        f.append("[zoom]nullsink;[t1]null[t2]")
    f.append(f"[t2][banner]overlay=(W-w)/2:{BANNER_Y}:shortest=1[t3]")
    f.append(f"[t3]drawbox=x=0:y={VID_Y-4}:w=1080:h=4:color=0xFFD400@1:t=fill,"
             f"drawbox=x=0:y={VID_Y+VID_H}:w=1080:h=4:color=0xFFD400@1:t=fill,subtitles={name}.ass[vo]")
    f.append("[ca]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[ao]")
    graph = os.path.join(HERE, name + ".filter")
    open(graph, "w").write(";\n".join(f))
    out = os.path.join(ROOT, c["out"])
    cmd = ["ffmpeg", "-v", "error", "-stats", "-y", "-i", src, "-loop", "1", "-i", BANNER, "-/filter_complex", graph,
           "-map", "[vo]", "-map", "[ao]", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True, cwd=HERE)
    print("wrote", out)


if __name__ == "__main__":
    for n in sys.argv[1:]:
        main(n)
