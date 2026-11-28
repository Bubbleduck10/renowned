// Short vertical promos for Leonida Live (the GTA VI discovery map).
//
// Shape of every video: a hook line, real footage of the map on a phone with
// thin captions underneath, and an end card. One component, driven by a script
// (see ./index.tsx), so a new video is a new script, not new code.
//
// House style, from the GTA 6 edits: steady held shots with a slow drift, big
// keyword pop-ups, thin lowercase captions, no transition whooshes, no sound
// effects (the sound is picked in the TikTok app).
//
// Text stays out of TikTok's own controls: nothing below y = 1600 or in the
// right-hand icon column.

import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export type Caption = { at: number; text: string };
export type Pop = { at: number; frames: number; text: string };
export type Clip = {
  src: string;        // file in public/leonida
  startAt: number;    // seconds into the footage
  frames: number;     // how long it is on screen
  rate?: number;      // playback speed
  zoom?: number;      // 1 = whole phone screen; more = closer on the middle
  shiftY?: number;    // moves the zoomed footage up (negative) or down, in px of the phone card
  captions: Caption[];
  pops?: Pop[];
};
export type PromoScript = { hook: string[]; thin: string; hookFrames: number; clips: Clip[]; endFrames: number };

export const promoFrames = (s: PromoScript) => s.hookFrames + s.clips.reduce((n, c) => n + c.frames, 0) + s.endFrames;

const INK = "#eef2ff";
const DIM = "#9aa6c7";
const PINK = "#ff4fa3";
const ORANGE = "#ffb02e";
const TEAL = "#35e0d0";
const NAVY = "#070b1c";
const HEAVY = '"Arial Black", "Segoe UI Black", Arial, sans-serif';
const LIGHT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const gradientText: React.CSSProperties = { backgroundImage: `linear-gradient(95deg, ${PINK}, ${ORANGE})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };

/** 0 to 1 over the first frames of a scene, and back to 0 over the last ones. */
function useFade(total: number, inFrames = 7, outFrames = 7) {
  const f = useCurrentFrame();
  return Math.min(interpolate(f, [0, inFrames], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [total - outFrames, total], [1, 0], { extrapolateLeft: "clamp" }));
}

const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  const drift = Math.sin(f / 90) * 40;
  return (
    <AbsoluteFill style={{ backgroundColor: NAVY }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 700px at ${50 + drift / 20}% 28%, rgba(53, 224, 208, 0.13), transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(900px 800px at ${48 - drift / 25}% 78%, rgba(255, 79, 163, 0.12), transparent 70%)` }} />
    </AbsoluteFill>
  );
};

const Hook: React.FC<{ lines: string[]; thin: string; frames: number }> = ({ lines, thin, frames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = useFade(frames, 1, 6);
  return (
    <AbsoluteFill style={{ opacity: fade, justifyContent: "center", alignItems: "center", padding: "0 90px 240px" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        {lines.map((line, i) => {
          const s = spring({ frame: f - i * 5, fps, config: { damping: 15, stiffness: 170 } });
          return (
            <div key={line} style={{ fontFamily: HEAVY, fontStyle: "italic", fontSize: 122, lineHeight: 1.02, letterSpacing: -3, textTransform: "uppercase", textAlign: "center",
              transform: `translateY(${(1 - s) * 60}px) scale(${0.92 + s * 0.08})`, opacity: s, ...(i === lines.length - 1 ? gradientText : { color: INK }), paddingRight: 14 }}>
              {line}
            </div>
          );
        })}
        <div style={{ marginTop: 34, fontFamily: LIGHT, fontWeight: 300, fontSize: 58, color: INK, textAlign: "center",
          opacity: interpolate(f, [lines.length * 5 + 14, lines.length * 5 + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          {thin}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// The phone card: 9:16 footage, 720 wide, sitting in the top of the frame.
const CARD = { width: 720, height: 1280, top: 150, radius: 46 };

const PhoneScene: React.FC<{ clip: Clip }> = ({ clip }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = useFade(clip.frames);
  const drift = interpolate(f, [0, clip.frames], [1, 1.035]); // the slow push-in on a held shot
  const zoom = clip.zoom ?? 1;
  const caption = [...clip.captions].reverse().find((c) => f >= c.at);
  const captionStart = caption?.at ?? 0;
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <div style={{ position: "absolute", left: (1080 - CARD.width) / 2, top: CARD.top, width: CARD.width, height: CARD.height, borderRadius: CARD.radius, overflow: "hidden",
        transform: `scale(${drift})`, transformOrigin: "50% 40%", border: "3px solid rgba(255,255,255,0.16)", boxShadow: "0 40px 120px rgba(0,0,0,0.65), 0 0 0 10px rgba(255,255,255,0.03)", backgroundColor: NAVY }}>
        <OffthreadVideo src={staticFile(`leonida/${clip.src}`)} startFrom={Math.round(clip.startAt * fps)} playbackRate={clip.rate ?? 1} muted
          style={{ width: "100%", height: "100%", objectFit: "cover", transform: `translateY(${clip.shiftY ?? 0}px) scale(${zoom})`, transformOrigin: "50% 50%" }} />
      </div>

      {(clip.pops ?? []).map((p) => {
        const local = f - p.at;
        if (local < 0 || local > p.frames) return null;
        const s = spring({ frame: local, fps, config: { damping: 12, stiffness: 190 } });
        const out = interpolate(local, [p.frames - 6, p.frames], [1, 0], { extrapolateLeft: "clamp" });
        return (
          <div key={p.text} style={{ position: "absolute", left: 0, right: 0, top: 210, display: "flex", justifyContent: "center", opacity: out }}>
            <div style={{ fontFamily: HEAVY, fontStyle: "italic", fontSize: 112, letterSpacing: -2, textTransform: "uppercase", padding: "6px 34px 10px 26px", borderRadius: 26,
              backgroundColor: "rgba(7, 11, 28, 0.88)", border: `3px solid ${TEAL}`, transform: `scale(${0.6 + s * 0.4}) rotate(-3deg)` }}>
              <span style={{ ...gradientText, paddingRight: 12 }}>{p.text}</span>
            </div>
          </div>
        );
      })}

      {caption ? (
        <div style={{ position: "absolute", left: 120, right: 120, top: CARD.top + CARD.height + 34, height: 150, display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
          <div style={{ fontFamily: LIGHT, fontWeight: 300, fontSize: 56, lineHeight: 1.18, color: INK, textAlign: "center", textShadow: "0 3px 16px rgba(0,0,0,0.8)",
            opacity: interpolate(f - captionStart, [0, 6], [0, 1], { extrapolateRight: "clamp" }), transform: `translateY(${interpolate(f - captionStart, [0, 8], [14, 0], { extrapolateRight: "clamp" })}px)` }}>
            {caption.text}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ frames: number }> = ({ frames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const s = spring({ frame: f - 2, fps, config: { damping: 14, stiffness: 150 } });
  const rise = (delay: number) => ({ opacity: interpolate(f, [delay, delay + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) });
  return (
    <AbsoluteFill style={{ opacity: fade, justifyContent: "center", alignItems: "center", padding: "0 80px 260px" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <div style={{ fontFamily: LIGHT, fontWeight: 700, fontSize: 34, letterSpacing: 6, textTransform: "uppercase", color: TEAL, ...rise(0) }}>unofficial GTA VI discovery map</div>
        <div style={{ fontFamily: HEAVY, fontStyle: "italic", textTransform: "uppercase", fontSize: 168, lineHeight: 0.92, letterSpacing: -5, textAlign: "center", transform: `scale(${0.9 + s * 0.1})` }}>
          <div style={{ ...gradientText, paddingRight: 20 }}>Leonida</div>
          <div style={{ color: "transparent", WebkitTextStroke: `5px ${TEAL}`, paddingRight: 20 }}>Live</div>
        </div>
        <div style={{ fontFamily: LIGHT, fontWeight: 300, fontSize: 60, color: INK, textAlign: "center", ...rise(12) }}>opens with the game, november 19</div>
        <div style={{ marginTop: 18, fontFamily: HEAVY, fontSize: 54, color: NAVY, backgroundColor: PINK, padding: "18px 46px", borderRadius: 22, ...rise(20) }}>link in bio</div>
        <div style={{ marginTop: 26, fontFamily: LIGHT, fontWeight: 400, fontSize: 28, color: DIM, textAlign: "center", ...rise(26) }}>fan-made. not affiliated with Rockstar Games.</div>
      </div>
    </AbsoluteFill>
  );
};

export const Promo: React.FC<PromoScript> = (script) => {
  let at = script.hookFrames;
  return (
    <AbsoluteFill>
      <Backdrop />
      <Sequence durationInFrames={script.hookFrames}>
        <Hook lines={script.hook} thin={script.thin} frames={script.hookFrames} />
      </Sequence>
      {script.clips.map((clip, i) => {
        const from = at;
        at += clip.frames;
        return (
          <Sequence key={`${clip.src}-${i}`} from={from} durationInFrames={clip.frames}>
            <PhoneScene clip={clip} />
          </Sequence>
        );
      })}
      <Sequence from={at} durationInFrames={script.endFrames}>
        <EndCard frames={script.endFrames} />
      </Sequence>
    </AbsoluteFill>
  );
};
