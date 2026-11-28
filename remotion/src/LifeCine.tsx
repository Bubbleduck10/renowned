// Lifestyle montage in the "Iman Gadzhi" letterbox style: each shot sits in a 16:9 band in the middle of a
// black vertical frame, muted film grade + grain, slow push-ins, cuts on the beat, one photo-stack flurry,
// small yellow lowercase labels and the True Trading banner in the bottom bar. Props from work/v5_life.py.
import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, Grain, fontFamily } from "./components/fx";
import { MusicTrack } from "./components/music";

type Shot = { from: number; dur: number; fy: number; label: string; kind: "video" | "stack"; src?: string; vol?: number; imgs?: string[]; bg?: string };
export type LifeCineProps = { shots: Shot[]; total: number; song?: string | null; songStart?: number; beat: number };
const FPS = 30;
export const lifeCineMetadata: CalculateMetadataFunction<LifeCineProps> = ({ props }) => ({ durationInFrames: Math.round(props.total * FPS) });
const GRADE = "saturate(0.78) contrast(1.08) brightness(0.97) sepia(0.12)";

const VideoShot: React.FC<{ s: Shot; len: number }> = ({ s, len }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, len], [1.0, 1.06]);
  return (
    <OffthreadVideo src={staticFile(s.src!)} volume={s.vol ?? 0} muted={!s.vol}
      style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${s.fy * 100}%`, transform: `scale(${z})`, filter: GRADE }} />
  );
};

/** Photos land one on top of another, each a little rotated, over a blurred backdrop. */
const Stack: React.FC<{ s: Shot; len: number; beat: number }> = ({ s, len, beat }) => {
  const f = useCurrentFrame();
  const step = Math.round((len / (s.imgs!.length + 0.5)));
  const rot = [-5, 4, -2, 6];
  const off = [[-60, -10], [70, 20], [-30, 30], [40, -20]];
  return (
    <AbsoluteFill>
      {s.bg ? <AbsoluteFill style={{ filter: "blur(18px) brightness(0.5) saturate(0.7)" }}>
        <OffthreadVideo src={staticFile(s.bg)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></AbsoluteFill> : null}
      {s.imgs!.map((src, i) => {
        const start = i * step;
        if (f < start) return null;
        const k = spring({ frame: f - start, fps: FPS, config: { damping: 14, stiffness: 200 } });
        return (
          <div key={i} style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%,-50%) translate(${off[i][0]}px, ${off[i][1] + (1 - k) * 80}px) rotate(${rot[i] * k}deg) scale(${0.85 + 0.15 * k})`, opacity: k }}>
            <Img src={staticFile(src)} style={{ height: 470, border: "10px solid #f4f1ea", borderBottomWidth: 34, boxShadow: "0 20px 50px rgba(0,0,0,.65)", filter: GRADE }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Label: React.FC<{ text: string; y: number; len: number }> = ({ text, y, len }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [4, 12, len - 8, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center", fontFamily, fontWeight: 600, fontSize: 40, letterSpacing: 1,
    color: COLORS.yellow, opacity: o, textTransform: "lowercase", textShadow: "0 2px 10px #000" }}>{text}</div>;
};

export const LifeCine: React.FC<LifeCineProps> = (p) => {
  const { width: W, height: H, fps } = useVideoConfig();
  const bandH = Math.round(W * 9 / 16), bandY = Math.round((H - bandH) / 2) - 40;
  const total = Math.round(p.total * fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {p.shots.map((s, i) => {
        const from = Math.round(s.from * fps), len = Math.round(s.dur * fps);
        return (
          <Sequence key={i} from={from} durationInFrames={len}>
            <div style={{ position: "absolute", left: 0, top: bandY, width: W, height: bandH, overflow: "hidden" }}>
              {s.kind === "stack" ? <Stack s={s} len={len} beat={p.beat} /> : <VideoShot s={s} len={len} />}
            </div>
            {s.label ? <Label text={s.label} y={bandY + bandH + 34} len={len} /> : null}
          </Sequence>
        );
      })}
      {/* soft vignette inside the band */}
      <div style={{ position: "absolute", left: 0, top: bandY, width: W, height: bandH, boxShadow: "inset 0 0 120px rgba(0,0,0,.55)", pointerEvents: "none" }} />
      <Img src={staticFile("brand/discord-banner-cut.png")} style={{ position: "absolute", left: (W - 400) / 2, top: bandY + bandH + 150, width: 400, opacity: 0.9 }} />
      {p.song ? <MusicTrack src={p.song} from={0} durationInFrames={total} songStartSec={p.songStart ?? 0} volume={0.8} fadeIn={6} fadeOut={40} /> : null}
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};

export const LIFE_CINE_DEFAULT: LifeCineProps = { shots: [], total: 2, song: null, beat: 0.4878 };
