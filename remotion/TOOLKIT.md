# Icy edit toolkit

Watch `out/Toolkit - effects reel.mp4` and `out/Toolkit - sound reel.mp4`, then ask by name, e.g. *"whip pan into the +$850K with imp_quick_zoom, freeze frame on the loss with tape_record_scratch"*.

## Video effects

- **WHIP PAN**: shot slides in sideways with motion blur
- **ZOOM THROUGH**: shot rushes in from big + blurred
- **IRIS REVEAL**: opens from a growing circle
- **DIAGONAL WIPE**: diagonal reveal
- **GLITCH IN**: RGB split + slice jitter entrance
- **IMPACT SHAKE + RGB**: camera shake with colour split on a hit
- **BEAT PULSE**: zoom bump on every beat
- **LIGHT LEAK**: warm light sweep
- **VHS SCANLINES**: retro CRT lines
- **CINEMATIC BARS**: black bars slide in
- **SPOTLIGHT**: darkens all but one spot
- **DRAW CIRCLE**: hand-drawn circle around something
- **DRAW ARROW**: arrow draws itself to a point
- **FREEZE FRAME**: pause + tilt + white border + label
- **3D TILT CARD**: footage as a floating tilted screen
- **SPLIT SCREEN**: two clips stacked
- **TYPEWRITER**: text types out with cursor
- **GLITCH TEXT**: RGB-jitter title
- **BOX CAPTIONS**: word-by-word captions, current word in a yellow box
- **COUNTDOWN**: flipping timer (e.g. days to GTA 6)
- **COUNT UP**: dollar number counts up and glows
- **Also available:** KINETIC TEXT (words spring in), PUSH CLIP (slow push), FLASH, POP ICON (emoji), VIGNETTE, GRAIN, PROGRESS BAR, BANNER

## Sounds (Mixkit, free license)

Angel's taste so far: no transition whoosh on every cut, each sound at most ~2x per video, no level-complete sting.

- **camera**: `cam_digital_shutter` (1.51s), `cam_shutter` (0.35s)
- **click / typing**: `ui_key_single` (1.21s), `ui_mouse_click` (0.46s), `ui_select_click` (1.1s), `ui_typewriter_ding` (1.76s), `ui_typing_short` (3.88s)
- **clock / countdown**: `time_clock_fast` (2.48s), `time_countdown_bleeps` (5.0s), `time_tick_single` (0.85s)
- **crowd**: `crowd_applause` (11.09s), `crowd_cheer` (10.06s), `crowd_laugh` (4.12s)
- **error / wrong**: `err_bass_buzzer` (2.55s), `err_wrong_buzz` (1.74s), `fail` (3.0s)
- **game (avoid: Angel disliked)**: `level_done` (3.54s)
- **heartbeat**: `heart_cinematic` (5.86s), `heart_single` (1.1s)
- **impact**: `bass_hit` (1.1s), `imp_big_cinematic` (7.93s), `imp_future_bass` (2.75s), `imp_movie` (5.99s), `imp_quick_zoom` (1.22s), `imp_short_boom` (1.26s), `imp_sub_knock` (3.0s), `imp_wood_hit` (0.42s), `impact_deep` (4.06s)
- **money**: `coin_prize` (1.96s), `coins` (1.02s), `money_coins_handling` (1.14s), `money_drop` (1.22s), `money_slot_payout` (10.86s)
- **notification / ding**: `notif_bell` (3.36s), `notif_correct` (1.96s), `notif_cyber` (2.12s), `notif_message` (1.06s), `notif_reveal` (2.27s)
- **pop**: `pop_hard` (1.17s), `pop_light` (0.18s)
- **riser**: `rise_cinematic` (2.58s), `rise_space_stutter` (6.54s)
- **tape / vinyl**: `tape_record_scratch` (1.11s), `tape_rewind_fast` (1.92s), `tape_stretch` (2.69s), `tape_vinyl_stop` (3.73s)
- **texture / sparkle**: `fx_radio_static` (1.31s), `fx_sparkle` (1.3s), `fx_wand_sparkle` (2.5s), `glitch` (1.4s)
- **transition (subtle)**: `trans_slide_hit` (1.11s), `trans_soft_wind` (1.39s), `trans_swipe` (1.06s), `trans_tech_slide` (1.65s), `trans_ui_zoom_in` (1.15s), `trans_ui_zoom_out` (1.15s), `whoosh_cine` (1.33s), `whoosh_fast` (1.76s)

## Graphics (watch `out/Toolkit - graphics reel.mp4`)

- **STICKER (CUTOUT)**: any image with its background removed, white outline, bounces in
- **IMAGE CARD**: photo on a white polaroid-style card with a caption
- **PHOTO B-ROLL**: full-screen photo with a slow push (Ken Burns)
- **MONEY RAIN** (any emoji can rain), **CONFETTI**, **SPARKS + SHOCKWAVE**, **SPEED LINES**
- **NOTIFICATION POP**: iPhone-style push notification
- **TWEET CARD**: X post card (for your own posts/quotes)
- **TICKER TAPE**: scrolling prices band
- **CHART DRAW**: a price line that draws itself with glow
- **SHINE TEXT**, **NEON TEXT**, **COMIC BURST** ("POW!"), **MAGNIFIER** (zoom lens on a spot)

## Images on demand

Describe what you want ("a shiba inu", "vice city skyline at sunset", "a lamborghini") and I run:

```
python tools/find_image.py "shiba inu dog" --n 8 --cutout
```

It searches **Openverse + Wikimedia Commons**, keeps only licences that allow commercial use and edits (CC0, public domain, CC BY, CC BY-SA), saves the picks to `remotion/public/images/<name>/`, makes a numbered contact sheet to choose from, and `--cutout` removes the background for stickers. Every file's author and licence is logged in `remotion/public/images/CREDITS.json`. **CC BY / BY-SA images need a credit line** (put it in the caption or description). Things that don't exist as photos (a GTA-style poster, you in Vice City) can be **AI-generated** with Higgsfield, which costs credits, so I'll ask first.

## Music (long-form layering)

- **Songs on parts of the timeline:** `<MusicTrack src from durationInFrames songStartSec>`, e.g. song A under the intro montage, silence for a talking scene, song B under the travel montage.
- **Start anywhere in a song:** skip the intro, start right on the drop.
- **Auto-ducking:** the music dips under your voice and comes back up between sentences, using the transcript's word timings.
- **Fade in / fade out** per music block.
- **Beat sync:** `python tools/beats.py song.mp3` finds the BPM, every beat and the big drops, so cuts, pulses and flashes land on the music.
- Demo: `out/Music layering demo.mp4` (montage cut every 2 beats, then voice with ducked music, then music swells back).
- **Where songs come from:** free-licence tracks (Mixkit music, YouTube Audio Library, Pixabay Music) are safe on YouTube. **Popular copyrighted songs get Content ID claims on YouTube** (the label takes the ad money, or the video gets muted or blocked). On TikTok/Reels, add trending songs inside the app instead of baking them in.

## Pro features (watch `out/Toolkit - pro reel.mp4`)

| Feature | How | Notes |
|---|---|---|
| **Auto first draft** | `python tools/make_draft.py raw.mkv --name x --song music/need-for-speed.mp3 --formats 916,169,11 --hooks "Hook A\|Hook B"` | Voice cleanup, transcript, cuts pauses/"um"/**retakes**, keyword pop-ups ($, %, 10x, "two minutes"…), captions, ducked music, banner. Writes `cuts.txt` listing every cut. |
| **Multi-format + hook tests** | same command (`--formats`, `--hooks`) | 9:16, 16:9, 1:1 + one 9:16 per hook |
| **Voice cleanup** | built into the draft (VOICE_CHAIN in make_draft.py) | rumble/hiss/noise cut, de-harsh, compression, loudness |
| **Text behind you** | `python tools/cutout_video.py clip.mp4` → `<TextBehind video cutout text/>` | MediaPipe selfie segmenter (~100 fps); put the text where background shows around your head |
| **Face tracking** | `python tools/face_track.py clip.mp4 --reframe vertical.mp4 --json track.json` | smooth camera that follows your face; JSON plugs into drafts |
| **Face filters** | `python tools/face_filters.py rec.mkv --crop 478:268:0:0 --preset beauty` · `--filters redness,smooth,under_eye` · `--grid 20` (compare all) | redness, smooth, under_eye, ring_light, eye_pop, shine, glow · presets beauty / pro. **Default = beauty** (Angel found pro and glow too unnatural). `--crop` pulls the face cam box out of an OBS recording. Face cam goes as a BOX at the top, never a bubble |
| **Colour grades** | `python tools/grade.py in.mp4 out.mp4 --look warm_film` · live: `<Grade look>` | warm_film, teal_orange, moody_night, clean_pop, bw_contrast, money_green |
| **Slow-mo / speed ramp** | `grade.py --slowmo 0.5` (smooth, slow to render) · `<SpeedRamp parts>` | normal → slow → fast on hits |
| **Live coin chart** | `python tools/coin_chart.py <mint> --hours 24 --res 15 --buy "2026-11-04 09:30" --sell "..."` → `CoinChart` | real candles, live MC ticker, buy/sell markers, % result |
| **Auto PnL card** | `PnLCard` (token, profit, invested, pct) | counts up, Icy-branded |
| **Brand kit** | `IntroSting`, `LowerThird`, `EndCard`, `BRAND` constants | handle, Discord banner, pump.fun code |
| **3D** | `<Coin3D label="ICY"/>`, `<Text3D/>` | WebGL via @remotion/three |
| **Animated stickers** | `python tools/lottie_emoji.py fire rocket ...` → `<LottieSticker/>` | Google Noto animated emoji (CC BY 4.0) |
| **Thumbnails** | `remotion still src/index.ts Thumbnail out.png --props=...` | layouts A/B/C, face cut-out + number + line |
| **AI B-roll (Higgsfield)** | Seedance 2.5, Grok Video 1.5, FLUX 3 Video | **costs credits** — I quote first (balance 1,208 on 2026-11-09) |

