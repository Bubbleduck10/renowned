"""One command: raw recording -> edited first draft (Remotion).

    python make_draft.py <raw video> --name my-video [--song music/need-for-speed.mp3] [--hooks "HOOK A|HOOK B|HOOK C"]
                         [--formats 916,169,11] [--no-render] [--keep-retakes]

1. voice cleanup  (rumble/hiss/noise reduction, de-harsh, compression, loudness)  -> voice_clean.wav
2. transcript     (faster-whisper, word timings)
3. cut list       (dead air >0.35s, "um"/"uh", false starts: a 3+ word phrase you repeat soon after)
4. keywords       ($ amounts, %, 10x, big numbers, a few topic words) -> big pop-ups
5. props JSON     -> remotion/public/drafts/<name>/props.json
6. render         Draft9x16 / Draft16x9 / Draft1x1 (+ one 9:16 file per hook variant)  -> icy-edits/out/
Everything it cut is listed in cuts.txt so a retake that was actually wanted can be put back.
"""
import argparse, json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REMOTION = os.path.join(ROOT, "remotion")
FPS = 30
FILLERS = {"um", "uh", "uhh", "umm", "er", "erm", "hmm"}
WORDNUM = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "twelve": 12,
           "fifteen": 15, "twenty": 20, "thirty": 30, "fifty": 50, "hundred": 100}
UNITS = {"minutes": "MIN", "minute": "MIN", "days": "DAYS", "weeks": "WEEKS", "hours": "HRS", "seconds": "SEC", "times": "x", "x": "x"}
TOPIC = {"gta": "GTA 6", "pump.fun": "pump.fun", "pumpfun": "pump.fun", "zero": "0", "today": "TODAY", "free": "FREE",
         "discord": "DISCORD", "axiom": "AXIOM"}
VOICE_CHAIN = ("highpass=f=80,lowpass=f=13000,afftdn=nf=-28:tn=1,"
               "equalizer=f=6500:t=q:w=2:g=-3,acompressor=threshold=-20dB:ratio=3:attack=10:release=150,"
               "loudnorm=I=-16:TP=-1.5:LRA=9")


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, **kw)


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation",
                          "-show_entries", "format=duration", "-of", "json", path], capture_output=True, text=True).stdout
    d = json.loads(out); st = d["streams"][0]
    w, h = st["width"], st["height"]
    rot = next((abs(int(sd.get("rotation", 0))) for sd in st.get("side_data_list", []) if "rotation" in sd), 0)
    if rot in (90, 270): w, h = h, w
    return w, h, float(d["format"]["duration"])


def silences(wav, noise="-38dB", d=0.35):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-"],
                       capture_output=True, text=True)
    ts = [float(x) for x in re.findall(r"silence_(?:start|end): ([0-9.]+)", r.stderr)]
    return list(zip(ts[0::2], ts[1::2]))


def transcribe(wav):
    from faster_whisper import WhisperModel
    a = np.frombuffer(run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    m = WhisperModel("small.en", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(a, word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
    return [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]


def norm(w):
    return re.sub(r"[^a-z0-9$%.]", "", w.lower())


def find_retakes(words, n=3, window=12, max_sec=7):
    """False starts: words[i:i+n] reappears at j soon after (<= window words, < max_sec) -> drop i..j-1.
    Kept tight on purpose: a common phrase said twice in a long sentence ("pop up on") is NOT a retake."""
    drop = set(); i = 0
    while i < len(words) - n:
        key = [norm(w["w"]) for w in words[i:i + n]]
        hit = None
        for j in range(i + 1, min(len(words) - n, i + window) + 1):
            if [norm(w["w"]) for w in words[j:j + n]] == key and words[j]["s"] - words[i]["s"] < max_sec:
                hit = j
        if hit:
            drop.update(range(i, hit)); i = hit
        else:
            i += 1
    return drop


def keywords(words):
    out = []
    for k, w in enumerate(words):
        t = w["w"]; n = norm(t)
        nxt = norm(words[k + 1]["w"]) if k + 1 < len(words) else ""
        big = None
        if re.match(r"^\$?\d[\d,.]*(k|m)?$", n) and (n.startswith("$") or nxt in ("dollars", "k", "grand", "thousand", "million", "%", "percent", "x")):
            big = t.rstrip(".,!?")
            if nxt in ("%", "percent"): big = re.sub(r"[^\d.]", "", big) + "%"
            elif nxt == "x": big = re.sub(r"[^\d.]", "", big) + "x"
            elif nxt in ("thousand", "k", "grand"): big = "$" + re.sub(r"[^\d.]", "", big) + "K"
            elif nxt == "million": big = "$" + re.sub(r"[^\d.]", "", big) + "M"
            elif not big.startswith("$") and nxt == "dollars": big = "$" + big
        elif re.match(r"^\d+(x|%)$", n): big = n.upper() if n.endswith("x") else n
        elif (n in WORDNUM or re.match(r"^\d+$", n)) and nxt in UNITS:
            v = WORDNUM.get(n, n); u = UNITS[nxt]
            big = f"{v}x" if u == "x" else f"{v} {u}"
        elif re.match(r"^\d{2,}$", n) and int(n) >= 10: big = n
        elif n in TOPIC: big = TOPIC[n]
        if big and (not out or w["s"] - out[-1]["s"] > 2.5):   # keep them spaced out
            out.append({"s": w["s"], "text": big, "idx": k})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("raw"); ap.add_argument("--name", required=True); ap.add_argument("--song", default=None)
    ap.add_argument("--hooks", default=""); ap.add_argument("--formats", default="916")
    ap.add_argument("--no-render", action="store_true"); ap.add_argument("--keep-retakes", action="store_true")
    ap.add_argument("--trim-start", type=float, default=0); ap.add_argument("--trim-end", type=float, default=0)
    ap.add_argument("--fix", default="", help='caption fixes "wrong=right,wrong2=right2"')
    a = ap.parse_args()
    slug = re.sub(r"[^a-z0-9]+", "-", a.name.lower()).strip("-")
    work = os.path.join(REMOTION, "public", "drafts", slug); os.makedirs(work, exist_ok=True)
    W, H, dur = probe(a.raw)
    end = a.trim_end or dur
    print(f"[1/6] proxy + voice cleanup  ({W}x{H}, {dur:.1f}s)")
    vf = "scale='if(gt(iw,ih),1920,-2)':'if(gt(iw,ih),-2,1920)',fps=30"
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.trim_start), "-to", str(end), "-i", a.raw, "-vf", vf, "-c:v", "libx264", "-preset", "fast",
         "-crf", "20", "-pix_fmt", "yuv420p", "-an", os.path.join(work, "src.mp4")])
    wav = os.path.join(work, "voice_clean.wav")
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.trim_start), "-to", str(end), "-i", a.raw, "-af", VOICE_CHAIN, "-ac", "1", "-ar", "48000", wav])
    W, H, dur = probe(os.path.join(work, "src.mp4"))

    print("[2/6] transcript")
    raw_wav = os.path.join(work, "_raw.wav")
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.trim_start), "-to", str(end), "-i", a.raw, "-ac", "1", "-ar", "16000", raw_wav])
    words = transcribe(raw_wav)   # original audio: cleanup can hide quiet words from the model
    os.remove(raw_wav)
    if a.fix:   # caption spelling fixes, e.g. --fix "Leonardo=Leonida,Leonetta=Leonida"
        rules = [r.split("=", 1) for r in a.fix.split(",") if "=" in r]
        for w in words:
            for x, y in rules:
                w["w"] = re.sub(re.escape(x), y, w["w"], flags=re.I)

    print("[3/6] cut list")
    drop = set() if a.keep_retakes else find_retakes(words)
    drop |= {k for k, w in enumerate(words) if norm(w["w"]) in FILLERS}
    keep = [(max(0.0, words[0]["s"] - 0.08) if words else 0.0, min(dur, (words[-1]["e"] + 0.25) if words else dur))]

    def subtract(segs, x, y):
        o = []
        for s, e in segs:
            if y <= s or x >= e: o.append((s, e)); continue
            if s < x: o.append((s, x))
            if y < e: o.append((y, e))
        return o
    for s, e in silences(wav):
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
    kept_words = [w for k, w in enumerate(words) if k not in drop and any(s <= (w["s"] + w["e"]) / 2 < e for s, e in keep)]
    ow = [{"t": w["w"], "s": round(out_t(w["s"]), 3), "e": round(out_t(w["e"]), 3)} for w in kept_words]
    total = sum(e - s for s, e in keep)

    print("[4/6] keywords")
    kws = [{"s": round(out_t(k["s"]), 3), "text": k["text"]} for k in keywords(kept_words)]

    with open(os.path.join(work, "cuts.txt"), "w", encoding="utf-8") as fh:
        fh.write(f"kept {total:.1f}s of {dur:.1f}s in {len(keep)} pieces\n\nDROPPED WORDS (fillers + false starts):\n")
        for k in sorted(drop): fh.write(f"  {words[k]['s']:7.2f}s  {words[k]['w']}\n")
        fh.write("\nKEYWORD POP-UPS:\n" + "".join(f"  {k['s']:6.2f}s  {k['text']}\n" for k in kws))

    print("[5/6] props")
    props = {"name": slug, "src": f"drafts/{slug}/src.mp4", "voice": f"drafts/{slug}/voice_clean.wav", "srcW": W, "srcH": H,
             "segments": [{"a": s, "b": e} for s, e in keep], "words": ow, "keywords": kws, "total": round(total, 3),
             "song": a.song, "hook": ""}
    if a.song:
        beats = os.path.join(REMOTION, "public", a.song.rsplit(".", 1)[0] + ".beats.json")
        if not os.path.exists(beats): run([sys.executable, os.path.join(ROOT, "tools", "beats.py"), os.path.join(REMOTION, "public", a.song)])
    pj = os.path.join(work, "props.json"); json.dump(props, open(pj, "w"), indent=1)
    print(f"      {len(keep)} pieces, {total:.1f}s (from {dur:.1f}s), {len(drop)} words dropped, {len(kws)} keyword pop-ups -> {pj}")

    if a.no_render: return
    print("[6/6] render")
    comps = {"916": "Draft9x16", "169": "Draft16x9", "11": "Draft1x1"}
    cli = os.path.join(REMOTION, "node_modules", "@remotion", "cli", "remotion-cli.js")
    label = {"916": "9x16", "169": "16x9", "11": "1x1"}
    jobs = [(comps[f], f"{slug} - DRAFT {label[f]}.mp4", props) for f in a.formats.split(",")]
    for i, hook in enumerate([h.strip() for h in a.hooks.split("|") if h.strip()]):
        jobs.append(("Draft9x16", f"{slug} - DRAFT hook {chr(65 + i)}.mp4", {**props, "hook": hook}))
    for comp, fname, p in jobs:
        tmp = os.path.join(work, f"_props_{comp}.json"); json.dump(p, open(tmp, "w"))
        out = os.path.join(ROOT, "out", fname)
        run(["node", cli, "render", "src/index.ts", comp, out, f"--props={tmp}", "--log=error"], cwd=REMOTION)
        print("      ->", out)


if __name__ == "__main__":
    main()
