// Reference reels: every effect (EffectsReel) and every sound (SoundReel), labelled by name,
// so Angel can watch once and ask for things by name ("whip pan + tape stop at 0:12").
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from "remotion";
import { COLORS, CountUp, Grain, PushClip, fontFamily } from "./components/fx";
import {
  BeatPulse, BoxCaptions, Countdown, DrawArrow, DrawCircle, FreezeFrame, GlitchIn, GlitchText, IrisIn, Letterbox,
  LightLeak, ProgressBar, RGBSplit, Scanlines, Sfx, SFX_NAMES, Shake, SplitScreen, Spotlight, Tilt3D, Typewriter,
  WhipIn, WipeIn, ZoomIn,
} from "./components/effects";
import SFX_DB from "./sfx.json";

const ITEM = 78; // frames per effect demo (2.6s)

const Clip: React.FC<{ src: string; start?: number }> = ({ src, start = 10 }) => (
  <OffthreadVideo src={staticFile(src)} startFrom={start} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
);

const Label: React.FC<{ n: number; name: string; sound?: string }> = ({ n, name, sound }) => (
  <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center" }}>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 30, color: COLORS.yellow, letterSpacing: 4 }}>EFFECT {String(n).padStart(2, "0")}</div>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 84, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,.8)" }}>{name}</div>
    {sound ? <div style={{ fontFamily, fontWeight: 600, fontSize: 34, color: "#ddd", marginTop: 6, textShadow: "0 4px 20px #000" }}>🔊 {sound}</div> : null}
  </div>
);

type Item = { name: string; sound?: string; at?: number; render: () => React.ReactNode };

const ITEMS: Item[] = [
  { name: "WHIP PAN", sound: "trans_swipe", at: 4, render: () => <WhipIn><Clip src="clips/IMG_0660.mp4" /></WhipIn> },
  { name: "ZOOM THROUGH", sound: "imp_quick_zoom", at: 4, render: () => <ZoomIn><Clip src="clips/IMG_0659.mp4" /></ZoomIn> },
  { name: "IRIS REVEAL", sound: "trans_ui_zoom_in", at: 6, render: () => <IrisIn><Clip src="clips/screen_pulse.mp4" /></IrisIn> },
  { name: "DIAGONAL WIPE", sound: "trans_slide_hit", at: 5, render: () => <WipeIn><Clip src="clips/IMG_0823.mp4" /></WipeIn> },
  { name: "GLITCH IN", sound: "glitch", at: 0, render: () => <GlitchIn frames={12}><Clip src="clips/screen_chart.mp4" /></GlitchIn> },
  { name: "IMPACT SHAKE + RGB", sound: "imp_sub_knock", at: 0, render: () => <Shake><RGBSplit><Clip src="clips/IMG_0669.mp4" /></RGBSplit></Shake> },
  { name: "BEAT PULSE", sound: "imp_wood_hit", at: 0, render: () => (
    <>
      <BeatPulse beats={[0, 20, 40, 60]}><Clip src="clips/IMG_0825.mp4" /></BeatPulse>
      {[20, 40, 60].map((b) => <Sfx key={b} name="imp_wood_hit" at={b} volume={0.6} />)}
    </>
  ) },
  { name: "LIGHT LEAK", sound: "fx_sparkle", at: 10, render: () => <><Clip src="clips/IMG_0823.mp4" /><LightLeak frames={ITEM} /></> },
  { name: "VHS SCANLINES", sound: "tape_rewind_fast", at: 0, render: () => <><Clip src="clips/IMG_0672.mp4" /><Scanlines opacity={0.35} /></> },
  { name: "CINEMATIC BARS", sound: "rise_cinematic", at: 14, render: () => <><Clip src="clips/screen_pulse.mp4" start={60} /><Letterbox /></> },
  { name: "SPOTLIGHT", sound: "heart_single", at: 6, render: () => <><Clip src="clips/IMG_0825.mp4" start={30} /><Spotlight x={560} y={760} r={300} /></> },
  { name: "DRAW CIRCLE", sound: "notif_message", at: 12, render: () => <><Clip src="clips/IMG_0825.mp4" start={30} /><DrawCircle x={560} y={760} w={620} h={260} /></> },
  { name: "DRAW ARROW", sound: "ui_mouse_click", at: 10, render: () => <><Clip src="clips/screen_pulse.mp4" start={120} /><DrawArrow x1={200} y1={1300} x2={520} y2={900} /></> },
  { name: "FREEZE FRAME", sound: "tape_record_scratch", at: 0, render: () => <FreezeFrame src="clips/IMG_0669.mp4" atFrame={30} label="WAIT FOR IT" /> },
  { name: "3D TILT CARD", sound: "trans_tech_slide", at: 2, render: () => <Tilt3D frames={ITEM}><Clip src="clips/IMG_0825.mp4" /></Tilt3D> },
  { name: "SPLIT SCREEN", sound: "err_wrong_buzz", at: 4, render: () => (
    <>
      <SplitScreen top={<Clip src="clips/IMG_0672.mp4" />} bottom={<Clip src="clips/IMG_0659.mp4" />} />
      <Sfx name="notif_correct" at={40} volume={0.5} />
    </>
  ) },
  { name: "TYPEWRITER", sound: "ui_typing_short", at: 0, render: () => <><AbsoluteFill style={{ background: "#05070a" }} /><Typewriter text="> buying the first real GTA 6 coin..." y={80} /></> },
  { name: "GLITCH TEXT", sound: "fx_radio_static", at: 0, render: () => <><Clip src="clips/screen_chart.mp4" /><AbsoluteFill style={{ background: "rgba(0,0,0,.55)" }} /><GlitchText text="GTA 6" size={260} /></> },
  { name: "BOX CAPTIONS", render: () => (
    <>
      <Clip src="clips/screen_pulse.mp4" start={200} />
      <BoxCaptions y={1200} words={[
        { t: "watch", s: 0.1, e: 0.5 }, { t: "how", s: 0.5, e: 0.8 }, { t: "fast", s: 0.8, e: 1.3 },
        { t: "this", s: 1.3, e: 1.6 }, { t: "coin", s: 1.6, e: 2.0 }, { t: "moves", s: 2.0, e: 2.6 },
      ]} />
    </>
  ) },
  { name: "COUNTDOWN", sound: "time_clock_fast", at: 0, render: () => <><AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #2a1f3d, #05060a 70%)" }} /><Countdown days={10} /></> },
  { name: "COUNT UP", sound: "coin_prize", at: 45, render: () => <><AbsoluteFill style={{ filter: "blur(26px) brightness(.4)" }}><Clip src="clips/IMG_0825.mp4" /></AbsoluteFill><CountUp to={850000} durationInFrames={45} size={190} label="best single trade" /></> },
];

export const EFFECTS_REEL_FRAMES = ITEMS.length * ITEM;

export const EffectsReel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    {ITEMS.map((it, i) => (
      <Sequence key={i} from={i * ITEM} durationInFrames={ITEM}>
        {it.render()}
        <Label n={i + 1} name={it.name} sound={it.sound} />
        {it.sound && it.at !== undefined ? <Sfx name={it.sound as never} at={it.at} volume={0.6} maxSeconds={2.5} /> : null}
      </Sequence>
    ))}
    <ProgressBar total={EFFECTS_REEL_FRAMES} />
    <Grain opacity={0.05} />
  </AbsoluteFill>
);

// ───────── sound reel: every sound with its name, grouped by category ─────────
const SLOT = 48; // 1.6s per sound
const SOUNDS = [...SFX_NAMES].sort((a, b) => SFX_DB[a].category.localeCompare(SFX_DB[b].category) || a.localeCompare(b));
export const SOUND_REEL_FRAMES = SOUNDS.length * SLOT;

export const SoundReel: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #182030, #05060a 75%)" }}>
    {SOUNDS.map((name, i) => (
      <Sequence key={name} from={i * SLOT} durationInFrames={SLOT}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 24 }}>
          <div style={{ fontFamily, fontWeight: 600, fontSize: 40, color: COLORS.yellow, letterSpacing: 3 }}>{SFX_DB[name].category.toUpperCase()}</div>
          <div style={{ fontFamily, fontWeight: 900, fontSize: 92, color: "#fff", textAlign: "center", width: "90%", wordBreak: "break-word" }}>{name}</div>
          <div style={{ fontFamily, fontWeight: 600, fontSize: 36, color: "#9aa" }}>{SFX_DB[name].duration}s · #{i + 1}</div>
        </AbsoluteFill>
        <Sfx name={name} at={10} volume={0.6} maxSeconds={(SLOT - 4) / 30} />
      </Sequence>
    ))}
    <ProgressBar total={SOUND_REEL_FRAMES} />
  </AbsoluteFill>
);
