# Renowned

Icy's video editing software: turns raw trading screen recordings into finished vertical (9:16) TikTok / Reels / Shorts edits.

It has two halves:

- **`tools/`**: Python tools for transcribing, cutting and cleaning footage
- **`remotion/`**: Remotion (React) compositions that render the final video

## What it does

- **One-command drafts** (`tools/make_draft.py`): voice cleanup, a faster-whisper transcript, and cuts for pauses, fillers and retakes. Outputs a 9:16, 16:9 or 1:1 draft.
- **Standard format** (`FaceScreen`):
  - a face cam box on top, the screen recording under it, and a bright blurred fill behind
  - thin lowercase captions with the active word highlighted
  - section titles with icons, keyword pop-ups, PnL and photo cards
  - a music bed that ducks under the voice
  - a header-only layout when there's no face cam
- **Trade hype clips** (`HypeTrade`): cuts a long trade recording down to about 30s.
  - real-time voice lines plus fast-forwards through chart-only stretches
  - BUY / ADDED / BONDED pops
  - the real PnL bar zoomed in up top
  - a PnL count-up at the end
- **Face filters** (`tools/face_filters.py`):
  - redness, smoothing, under-eye, ring light, eye pop, shine, glow
  - preset `beauty` (redness + smooth) is the default
- **Extras:**
  - `cutout_video.py`: subject cutouts, for text behind the person
  - `face_track.py`: face tracking
  - `grade.py`: colour grades
  - `beats.py`: beat and drop detection
  - `coin_chart.py`: coin charts
  - `find_image.py`: licence-safe image search
  - `lottie_emoji.py`: animated emoji
  - `Thumbnail`: thumbnail stills

See `remotion/TOOLKIT.md` for the full effects / graphics / sounds menu, and `remotion/STYLE-NOTES.md` for style references.

## Setup

```powershell
cd remotion
npm install
```

You also need:

- **ffmpeg** on your PATH
- **Python 3.11+** with:
  - `faster-whisper`
  - `opencv-python-headless==4.10.*`
  - `numpy`
  - `pillow`
  - `mediapipe` (for cutouts)

Music and sound effects are **not included**, because Mixkit's licence doesn't allow redistributing them. Put your own files in `remotion/public/music` and `remotion/public/sfx`. Names are listed in `remotion/src/sfx.json`.

## Use

- **Preview:** `npx remotion studio src/index.ts`
- **Render:** `npx remotion render src/index.ts <Composition> out.mp4 --props=props.json`
- **Per-video edits:** each video has a props script in `work/<video>.py`. `work/v1_launch.py` is the FaceScreen template; `work/v2_hype.py` is the HypeTrade template.

## Licences

- Remotion is free for individuals and companies of up to 3 people. Selling or distributing this software needs a Remotion company licence.
- The Twemoji icons are CC-BY 4.0 (© Twitter / X).
