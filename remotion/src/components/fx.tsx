// Reusable motion-graphics building blocks for Icy's edits.
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";

export const { fontFamily } = loadFont("normal", { weights: ["600", "900"], subsets: ["latin"] });

export const COLORS = { green: "#3DFF8F", red: "#FF4D5E", yellow: "#FFD400", white: "#FFFFFF" };

/** Words spring in one after another, each with a blur-to-sharp and rise. */
export const KineticText: React.FC<{
  text: string;
  size?: number;
  color?: string;
  stagger?: number;
  weight?: number;
  y?: number;
}> = ({ text, size = 110, color = COLORS.white, stagger = 4, weight = 900, y = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${y}px)` }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: size * 0.25,
          width: "88%",
          fontFamily,
          fontWeight: weight,
          fontSize: size,
          lineHeight: 1.05,
          color,
          textAlign: "center",
          letterSpacing: -size * 0.02,
          textShadow: "0 8px 40px rgba(0,0,0,0.6)",
        }}
      >
        {words.map((w, i) => {
          const s = spring({ frame: frame - i * stagger, fps, config: { damping: 14, stiffness: 160, mass: 0.6 } });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                opacity: s,
                filter: `blur(${(1 - s) * 18}px)`,
                transform: `translateY(${(1 - s) * 60}px) scale(${0.85 + 0.15 * s})`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** A dollar figure that counts up with an ease-out and glows in its colour. */
export const CountUp: React.FC<{
  to: number;
  from?: number;
  durationInFrames: number;
  prefix?: string;
  color?: string;
  size?: number;
  label?: string;
}> = ({ to, from = 0, durationInFrames, prefix = "+$", color = COLORS.green, size = 230, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const v = from + (to - from) * p;
  const txt = v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : v.toFixed(0);
  const landed = spring({ frame: frame - durationInFrames, fps, config: { damping: 9, stiffness: 220 } });
  const scale = 1 + 0.12 * Math.sin(Math.min(landed, 1) * Math.PI);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column" }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: size,
          color,
          letterSpacing: -size * 0.04,
          transform: `scale(${scale})`,
          textShadow: `0 0 30px ${color}AA, 0 0 90px ${color}66, 0 10px 40px rgba(0,0,0,0.7)`,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {prefix}
        {txt}
      </div>
      {label ? (
        <div style={{ fontFamily, fontWeight: 600, fontSize: 52, color: "#fff", opacity: 0.85, marginTop: 10 }}>
          {label}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** A clip that slowly pushes in, enters with a zoom-through (scale + blur) and can shake on impact. */
export const PushClip: React.FC<{
  src: string;
  durationInFrames: number;
  startFrom?: number;
  shake?: boolean;
  enterFrames?: number;
}> = ({ src, durationInFrames, startFrom = 0, shake = false, enterFrames = 8 }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, enterFrames], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.exp) });
  const push = interpolate(frame, [0, durationInFrames], [1.0, 1.08]);
  const scale = push * (1.35 - 0.35 * enter);
  const blur = (1 - enter) * 22;
  const amp = shake ? 18 * Math.exp(-frame / 6) : 0;
  const dx = amp * Math.sin(frame * 2.1);
  const dy = amp * Math.cos(frame * 2.7);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <OffthreadVideo
        src={staticFile(src)}
        startFrom={startFrom}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
          filter: `blur(${blur}px)`,
        }}
      />
    </AbsoluteFill>
  );
};

/** Quick full-screen flash (white or tinted) at the start of a sequence. */
export const Flash: React.FC<{ color?: string; frames?: number; strength?: number }> = ({
  color = "#ffffff",
  frames = 6,
  strength = 0.75,
}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, frames], [strength, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ backgroundColor: color, opacity: o, mixBlendMode: "screen" }} />;
};

/** Emoji / image that bounces in, drifts up and shrinks out. */
export const PopIcon: React.FC<{ src: string; x: number; y: number; size: number; durationInFrames: number }> = ({
  src,
  x,
  y,
  size,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inS = spring({ frame, fps, config: { damping: 8, stiffness: 200 } });
  const out = interpolate(frame, [durationInFrames - 5, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = inS * out;
  return (
    <Img
      src={staticFile(src)}
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2 - frame * 1.2,
        width: size,
        height: size,
        transform: `scale(${s}) rotate(${(1 - inS) * -20}deg)`,
        filter: "drop-shadow(0 12px 30px rgba(0,0,0,0.5))",
      }}
    />
  );
};

/** Soft dark gradient so text reads over busy footage. */
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** Film grain for a less "digital" look. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        opacity,
        mixBlendMode: "overlay",
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        backgroundPosition: `${(frame * 37) % 160}px ${(frame * 53) % 160}px`,
      }}
    />
  );
};

/** True Trading banner, slides up and sits in the safe area. */
export const Banner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 15 } });
  return (
    <Img
      src={staticFile("brand/discord-banner-cut.png")}
      style={{ position: "absolute", left: (1080 - 460) / 2, top: 1452 + (1 - s) * 200, width: 460, opacity: s }}
    />
  );
};
