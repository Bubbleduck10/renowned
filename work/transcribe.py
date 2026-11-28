import sys, json, subprocess, os
from faster_whisper import WhisperModel
src, out = sys.argv[1], sys.argv[2]
wav = out + ".wav"
import numpy as np
raw=subprocess.run(["ffmpeg","-v","error","-i",src,"-ac","1","-ar","16000","-f","f32le","-"],check=True,capture_output=True).stdout
audio=np.frombuffer(raw,dtype=np.float32)
m = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, _ = m.transcribe(audio, word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
words=[]
for s in segs:
    for w in s.words: words.append({"w":w.word.strip(),"s":round(w.start,2),"e":round(w.end,2)})
json.dump(words, open(out,"w"))
# readable dump
line=[];ls=None
for w in words:
    if ls is None: ls=w["s"]
    line.append(w["w"])
    if w["w"].endswith(('.','?','!')) or len(line)>14:
        print(f"[{ls:6.2f}-{w['e']:6.2f}] "+" ".join(line)); line=[];ls=None
if line: print(f"[{ls:6.2f}] "+" ".join(line))
