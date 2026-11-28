"""Find the beat grid of a song so cuts / pulses can land on it.

    python beats.py path/to/song.mp3 [--start 0] [--end 90]

Prints the tempo (BPM) and writes <song>.beats.json next to the song:
  {"bpm": 128.0, "beats": [0.47, 0.94, ...], "downbeats": [...every 4th...], "drops": [...big energy jumps...]}
Method: spectral-flux onset envelope -> tempo by autocorrelation -> beat phase that best matches
the onsets -> beats snapped to the nearest onset. "drops" are the biggest jumps in loudness
(good spots for the hardest cut / impact).
"""
import argparse, json, subprocess, sys
import numpy as np

SR, HOP, WIN = 22050, 256, 1024


def load(path, start, end):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start)] + (["-to", str(end)] if end else []) + ["-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("song"); ap.add_argument("--start", type=float, default=0); ap.add_argument("--end", type=float, default=0)
    a = ap.parse_args()
    x = load(a.song, a.start, a.end)
    frames = np.lib.stride_tricks.sliding_window_view(x, WIN)[::HOP] * np.hanning(WIN)
    S = np.log1p(np.abs(np.fft.rfft(frames, axis=1)) * 10)
    flux = np.r_[0, np.maximum(0, np.diff(S, axis=0)).sum(1)]
    flux = (flux - flux.mean()) / (flux.std() + 1e-9)
    fps = SR / HOP
    # tempo: autocorrelation peak between 70 and 180 BPM (prefer 90-160)
    ac = np.correlate(flux, flux, "full")[len(flux) - 1:]
    lags = np.arange(len(ac)); bpm = 60 * fps / np.maximum(lags, 1)
    ok = (bpm >= 70) & (bpm <= 180)
    weight = np.exp(-0.5 * ((bpm - 120) / 40) ** 2)
    lag = lags[ok][np.argmax((ac * weight)[ok])]
    period = lag  # frames per beat
    # phase: offset whose comb best matches the onsets
    best, phase = -1e9, 0
    for p in range(int(period)):
        idx = np.arange(p, len(flux), period).astype(int)
        sc = flux[idx].sum()
        if sc > best: best, phase = sc, p
    beats = []
    for i in np.arange(phase, len(flux), period):
        lo, hi = int(max(0, i - period * 0.15)), int(min(len(flux), i + period * 0.15 + 1))
        j = lo + int(np.argmax(flux[lo:hi]))  # snap to nearest onset
        beats.append(round(a.start + j / fps, 3))
    # loudness envelope -> drops (largest positive jumps over ~1 bar)
    rms = np.sqrt(np.convolve(x ** 2, np.ones(SR // 10) / (SR // 10), "same"))[::HOP]
    jump = np.r_[np.zeros(int(fps * 2)), rms[int(fps * 2):] - rms[:-int(fps * 2)]]
    drops = []
    for j in np.argsort(jump)[::-1]:
        t = a.start + j / fps
        if all(abs(t - d) > 6 for d in drops): drops.append(round(float(t), 2))
        if len(drops) >= 4: break
    out = {"bpm": round(60 * fps / period, 1), "beats": beats, "downbeats": beats[::4], "drops": sorted(drops)}
    dst = a.song.rsplit(".", 1)[0] + ".beats.json"
    json.dump(out, open(dst, "w"), indent=1)
    print(f"{out['bpm']} BPM, {len(beats)} beats, drops at {out['drops']} -> {dst}")


if __name__ == "__main__":
    main()
