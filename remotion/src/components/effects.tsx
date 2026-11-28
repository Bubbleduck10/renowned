// Effect library v2 — transitions, overlays, highlights, text styles and a hit-aligned SFX player.
// Every effect is a plain React component driven by the current frame, so they stack freely.
import React from "react";
import {
  AbsoluteFill, Audio, Easing, Freeze, interpolate, OffthreadVideo, Sequence, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import SFX_DB from "../sfx.json";
import { COLORS, fontFamily } from "./fx";

type SfxName = keyof typeof SFX_DB;
export const SFX_NAMES = Object.keys(SFX_DB) as SfxName[];

/** Plays a sound so its *hit* (impact / peak) lands exactly on frame `at`. */
export const Sfx: React.FC<{ name: SfxName; at: number; volume?: number; maxSeconds?: number }> = ({
  name, at, volume = 0.6, maxSeconds,
}) => {
  const { fps } = useVideoConfig();
  const info = SFX_DB[name];
  const lead = Math.round(info.hit * fps);
  const from = at - lead;
  const len = Math.round((maxSeconds ?? info.duration) * fps);
  return (
    <Sequence from={Math.max(0, from)} durationInFrames={len}>
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={volume} startFrom={Math.max(0, -from)} />
    </Sequence>
  );
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ───────────────────────── transitions (wrap the INCOMING shot; `frames` = transition length) ─────────

/** Whip pan: shot slides in sideways with heavy motion blur. */
export const WhipIn: React.FC<{ frames?: number; dir?: 1 | -1; children: React.ReactNode }> = ({ frames = 8, dir = 1, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ transform: `translateX(${(1 - p) * 1080 * dir}px)`, filter: `blur(${(1 - p) * 40}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/** Zoom-through: shot rushes in from big + blurred. */
export const ZoomIn: React.FC<{ frames?: number; children: React.ReactNode }> = ({ frames = 9, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
  return (
    <AbsoluteFill style={{ transform: `scale(${2.2 - 1.2 * p})`, filter: `blur(${(1 - p) * 30}px)`, opacity: 0.3 + 0.7 * p }}>
      {children}
    </AbsoluteFill>
  );
};

/** Circle reveal: shot opens from a growing circle (iris). */
export const IrisIn: React.FC<{ frames?: number; x?: number; y?: number; children: React.ReactNode }> = ({ frames = 12, x = 540, y = 960, children }) => {
  const f = useCurrentFrame();
  const r = interpolate(f, [0, frames], [0, 2300], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return <AbsoluteFill style={{ clipPath: `circle(${r}px at ${x}px ${y}px)` }}>{children}</AbsoluteFill>;
};

/** Diagonal wipe reveal. */
export const WipeIn: React.FC<{ frames?: number; children: React.ReactNode }> = ({ frames = 10, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const a = -40 + p * 260; // percent
  return <AbsoluteFill style={{ clipPath: `polygon(0 0, ${a}% 0, ${a - 40}% 100%, 0 100%)` }}>{children}</AbsoluteFill>;
};

/** Glitch-in: RGB-split + slice jitter for the first frames. */
export const GlitchIn: React.FC<{ frames?: number; children: React.ReactNode }> = ({ frames = 8, children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, frames], [1, 0], clamp);
  if (k <= 0) return <AbsoluteFill>{children}</AbsoluteFill>;
  const j = (n: number) => Math.sin(f * 12.9898 + n * 78.233) * 43758.5453 % 1;
  const off = 40 * k;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${off}px)`, mixBlendMode: "screen", filter: "url(#none) sepia(1) saturate(8) hue-rotate(-50deg)", opacity: 0.8 }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${-off}px)`, mixBlendMode: "screen", filter: "sepia(1) saturate(8) hue-rotate(160deg)", opacity: 0.8 }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ clipPath: `inset(${Math.abs(j(1)) * 80}% 0 ${Math.abs(j(2)) * 10}% 0)`, transform: `translateX(${j(3) * 80 * k}px)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

// ───────────────────────── overlays / camera ─────────────────────────

/** Camera shake that decays (impact). */
export const Shake: React.FC<{ amp?: number; decay?: number; children: React.ReactNode }> = ({ amp = 22, decay = 7, children }) => {
  const f = useCurrentFrame();
  const a = amp * Math.exp(-f / decay);
  return (
    <AbsoluteFill style={{ transform: `translate(${a * Math.sin(f * 2.1)}px, ${a * Math.cos(f * 2.7)}px) rotate(${a * 0.02 * Math.sin(f * 1.3)}deg) scale(1.04)` }}>
      {children}
    </AbsoluteFill>
  );
};

/** Beat pulse: quick scale bump at each frame in `beats`. */
export const BeatPulse: React.FC<{ beats: number[]; amount?: number; children: React.ReactNode }> = ({ beats, amount = 0.06, children }) => {
  const f = useCurrentFrame();
  let s = 1;
  for (const b of beats) if (f >= b && f < b + 8) s = Math.max(s, 1 + amount * (1 - (f - b) / 8));
  return <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

/** Chromatic aberration hit on top of whatever is below (use with a short Sequence). */
export const RGBSplit: React.FC<{ frames?: number; children: React.ReactNode }> = ({ frames = 10, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, frames], [18, 0], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill>{children}</AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${o}px, ${-o * 0.4}px)`, mixBlendMode: "screen", opacity: 0.55, filter: "sepia(1) saturate(9) hue-rotate(-45deg)" }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${-o}px, ${o * 0.4}px)`, mixBlendMode: "screen", opacity: 0.55, filter: "sepia(1) saturate(9) hue-rotate(170deg)" }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Warm light leak sweeping across the frame. */
export const LightLeak: React.FC<{ frames?: number; hue?: number }> = ({ frames = 40, hue = 25 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], clamp);
  const o = Math.sin(p * Math.PI) * 0.85;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: o, pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 40% at ${-20 + p * 140}% ${30 + p * 30}%, hsla(${hue},100%,60%,0.9), transparent 70%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 40% 60% at ${110 - p * 120}% ${80 - p * 40}%, hsla(${hue + 30},100%,55%,0.7), transparent 70%)` }} />
    </AbsoluteFill>
  );
};

/** VHS / CRT scanlines + slight colour bleed. */
export const Scanlines: React.FC<{ opacity?: number }> = ({ opacity = 0.18 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none", opacity, mixBlendMode: "multiply",
        backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.9) 0px, rgba(0,0,0,0.9) 2px, transparent 2px, transparent 5px)",
        backgroundPosition: `0 ${(f * 2) % 5}px`,
      }}
    />
  );
};

/** Cinematic letterbox bars that slide in. */
export const Letterbox: React.FC<{ height?: number; frames?: number }> = ({ height = 230, frames = 12 }) => {
  const f = useCurrentFrame();
  const h = interpolate(f, [0, frames], [0, height], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: h, background: "#000" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: h, background: "#000" }} />
    </AbsoluteFill>
  );
};

/** Spotlight: darkens everything except a circle that opens on (x, y). */
export const Spotlight: React.FC<{ x: number; y: number; r?: number; frames?: number; dim?: number }> = ({ x, y, r = 260, frames = 10, dim = 0.72 }) => {
  const f = useCurrentFrame();
  const rr = interpolate(f, [0, frames], [r * 3, r], { ...clamp, easing: Easing.out(Easing.cubic) });
  const d = interpolate(f, [0, frames], [0, dim], clamp);
  return <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(circle ${rr}px at ${x}px ${y}px, transparent 92%, rgba(0,0,0,${d}) 100%)` }} />;
};

// ───────────────────────── highlights ─────────────────────────

/** Hand-drawn circle that draws itself around (x, y). */
export const DrawCircle: React.FC<{ x: number; y: number; w: number; h: number; color?: string; frames?: number }> = ({ x, y, w, h, color = COLORS.yellow, frames = 12 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const L = 2000;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round"
        pathLength={L} strokeDasharray={L} strokeDashoffset={L * (1 - p)} transform={`rotate(-4 ${x} ${y})`}
        style={{ filter: `drop-shadow(0 0 12px ${color})` }} />
    </svg>
  );
};

/** Arrow that draws itself from (x1,y1) to (x2,y2). */
export const DrawArrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; color?: string; frames?: number }> = ({ x1, y1, x2, y2, color = COLORS.yellow, frames = 10 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ex = x1 + (x2 - x1) * p, ey = y1 + (y2 - y1) * p;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hs = 46 * Math.min(1, p * 2);
  const h1 = [ex - hs * Math.cos(ang - 0.5), ey - hs * Math.sin(ang - 0.5)];
  const h2 = [ex - hs * Math.cos(ang + 0.5), ey - hs * Math.sin(ang + 0.5)];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, filter: `drop-shadow(0 0 10px ${color})` }}>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={12} strokeLinecap="round" />
      <polyline points={`${h1[0]},${h1[1]} ${ex},${ey} ${h2[0]},${h2[1]}`} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/** Freeze-frame "pause": freezes the clip, zooms in slightly, white border + label. */
export const FreezeFrame: React.FC<{ src: string; atFrame: number; label?: string }> = ({ src, atFrame, label = "PAUSE" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${0.86 + 0.02 * s}) rotate(${-2 * s}deg)`, border: "14px solid #fff", boxShadow: "0 30px 80px rgba(0,0,0,.7)" }}>
        <Freeze frame={atFrame}>
          <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.6)" }} />
        </Freeze>
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 260, width: "100%", textAlign: "center", fontFamily, fontWeight: 900, fontSize: 90, color: "#fff", opacity: s, letterSpacing: 6 }}>
        ❚❚ {label}
      </div>
    </AbsoluteFill>
  );
};

/** 3D tilted card: footage floats as a perspective-tilted phone/screen. */
export const Tilt3D: React.FC<{ children: React.ReactNode; frames?: number }> = ({ children, frames = 40 }) => {
  const f = useCurrentFrame();
  const ry = interpolate(f, [0, frames], [-28, -12], clamp);
  const rx = interpolate(f, [0, frames], [14, 6], clamp);
  return (
    <AbsoluteFill style={{ perspective: 1600, justifyContent: "center", alignItems: "center", background: "radial-gradient(circle at 50% 40%, #1d2638, #05060a 70%)" }}>
      <div style={{ width: 760, height: 1350, borderRadius: 48, overflow: "hidden", transform: `rotateY(${ry}deg) rotateX(${rx}deg)`, boxShadow: "40px 60px 120px rgba(0,0,0,.75)", border: "6px solid #222" }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Split screen: two clips stacked top/bottom. */
export const SplitScreen: React.FC<{ top: React.ReactNode; bottom: React.ReactNode }> = ({ top, bottom }) => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: 0, left: 0, width: 1080, height: 958, overflow: "hidden" }}>{top}</div>
    <div style={{ position: "absolute", top: 962, left: 0, width: 1080, height: 958, overflow: "hidden" }}>{bottom}</div>
    <div style={{ position: "absolute", top: 956, left: 0, width: 1080, height: 8, background: COLORS.yellow }} />
  </AbsoluteFill>
);

// ───────────────────────── text styles ─────────────────────────

/** Typewriter text with a blinking cursor (+ pair it with ui_typing_short). */
export const Typewriter: React.FC<{ text: string; cps?: number; size?: number; y?: number }> = ({ text, cps = 22, size = 88, y = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = Math.min(text.length, Math.floor((f / fps) * cps));
  const cursor = Math.floor(f / 8) % 2 === 0;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${y}px)` }}>
      <div style={{ fontFamily: "Consolas, monospace", fontWeight: 700, fontSize: size, color: COLORS.green, width: "86%", textShadow: `0 0 20px ${COLORS.green}88` }}>
        {text.slice(0, n)}<span style={{ opacity: cursor ? 1 : 0 }}>▌</span>
      </div>
    </AbsoluteFill>
  );
};

/** Glitchy text: RGB offsets that jitter. */
export const GlitchText: React.FC<{ text: string; size?: number; color?: string }> = ({ text, size = 170, color = "#fff" }) => {
  const f = useCurrentFrame();
  const j = Math.sin(f * 7.3) * Math.sin(f * 1.7);
  const o = (Math.abs(j) > 0.6 ? 14 : 3) * Math.sign(j || 1);
  const base: React.CSSProperties = { position: "absolute", width: "100%", textAlign: "center", fontFamily, fontWeight: 900, fontSize: size, letterSpacing: -4 };
  return (
    <AbsoluteFill style={{ justifyContent: "center" }}>
      <div style={{ position: "relative", height: size }}>
        <div style={{ ...base, color: "#ff2e63", transform: `translateX(${o}px)`, opacity: 0.8 }}>{text}</div>
        <div style={{ ...base, color: "#08f7fe", transform: `translateX(${-o}px)`, opacity: 0.8 }}>{text}</div>
        <div style={{ ...base, color }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

/** TikTok-style captions: word-by-word, current word in a coloured box that bounces. */
export const BoxCaptions: React.FC<{ words: { t: string; s: number; e: number }[]; y?: number }> = ({ words, y = 1250 }) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const now = f / fps;
  const idx = words.findIndex((w) => now >= w.s && now < w.e);
  if (idx < 0) return null;
  const chunkStart = idx - (idx % 3);
  const chunk = words.slice(chunkStart, chunkStart + 3);
  // shrink long chunks so they never run off the 1080px frame (~0.72em per uppercase char + padding)
  const chars = chunk.reduce((n, w) => n + w.t.length, 0);
  const fontSize = Math.min(76, Math.floor((width * 0.9 - chunk.length * 54) / (chars * 0.72)));
  return (
    <div style={{ position: "absolute", top: y, width: "100%", display: "flex", justifyContent: "center", gap: 22 }}>
      {chunk.map((w, i) => {
        const on = chunkStart + i === idx;
        const s = on ? spring({ frame: f - Math.round(w.s * fps), fps, config: { damping: 10, stiffness: 300 } }) : 1;
        return (
          <span key={i} style={{
            fontFamily, fontWeight: 900, fontSize, color: on ? "#000" : "#fff", textTransform: "uppercase", whiteSpace: "nowrap",
            background: on ? COLORS.yellow : "transparent", borderRadius: 14, padding: "4px 16px",
            transform: `scale(${on ? 0.9 + 0.12 * s : 1})`, WebkitTextStroke: on ? "0" : "3px #000",
          }}>{w.t}</span>
        );
      })}
    </div>
  );
};

/** Countdown timer (e.g. GTA 6 release) with flipping digits. */
export const Countdown: React.FC<{ days: number; label?: string }> = ({ days, label = "UNTIL GTA 6" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flip = spring({ frame: f % 30, fps, config: { damping: 14 } });
  const secs = 59 - (Math.floor(f / 30) % 60);
  const cell = (v: string, k: string) => (
    <div key={k} style={{ background: "#111", border: "3px solid #333", borderRadius: 18, padding: "16px 22px", fontFamily, fontWeight: 900, fontSize: 130, color: "#fff", minWidth: 150, textAlign: "center", transform: k === "s" ? `rotateX(${(1 - flip) * 70}deg)` : undefined }}>{v}</div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 30, perspective: 800 }}>
      <div style={{ display: "flex", gap: 16 }}>
        {cell(String(days).padStart(2, "0"), "d")}{cell("23", "h")}{cell(String(secs).padStart(2, "0"), "s")}
      </div>
      <div style={{ display: "flex", gap: 100, fontFamily, fontWeight: 600, fontSize: 34, color: "#aaa", marginTop: -10 }}>
        <span>DAYS</span><span>HRS</span><span>SEC</span>
      </div>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 70, color: COLORS.yellow }}>{label}</div>
    </AbsoluteFill>
  );
};

/** Progress bar along the top (retention trick: "how much is left"). */
export const ProgressBar: React.FC<{ total: number; color?: string }> = ({ total, color = COLORS.yellow }) => {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", top: 0, left: 0, height: 12, width: `${(f / total) * 100}%`, background: color, boxShadow: `0 0 16px ${color}` }} />;
};

// ───────────────────────── colour grades (live preview versions of tools/grade.py) ─────────────────────────
const LOOKS: Record<string, { filter: string; tint?: string; blend?: React.CSSProperties["mixBlendMode"] }> = {
  warm_film: { filter: "contrast(1.06) saturate(0.88) sepia(0.18)", tint: "rgba(255,150,60,0.10)", blend: "soft-light" },
  teal_orange: { filter: "contrast(1.1) saturate(1.1)", tint: "linear-gradient(180deg, rgba(0,140,160,0.18), rgba(255,140,40,0.14))", blend: "soft-light" },
  moody_night: { filter: "contrast(1.15) brightness(0.92) saturate(0.8)", tint: "rgba(30,60,140,0.22)", blend: "soft-light" },
  clean_pop: { filter: "contrast(1.08) saturate(1.25) brightness(1.02)" },
  bw_contrast: { filter: "grayscale(1) contrast(1.35)" },
  money_green: { filter: "contrast(1.08) saturate(1.05)", tint: "rgba(40,200,110,0.12)", blend: "soft-light" },
};
export const LOOK_NAMES = Object.keys(LOOKS);

/** Wrap any footage to grade it live: <Grade look="warm_film">…</Grade> */
export const Grade: React.FC<{ look: keyof typeof LOOKS | string; children: React.ReactNode }> = ({ look, children }) => {
  const L = LOOKS[look] ?? LOOKS.clean_pop;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: L.filter }}>{children}</AbsoluteFill>
      {L.tint ? <AbsoluteFill style={{ background: L.tint, mixBlendMode: L.blend ?? "soft-light", pointerEvents: "none" }} /> : null}
    </AbsoluteFill>
  );
};

/**
 * Speed ramp: play one clip through several speed sections, e.g.
 * [{frames: 20, rate: 1}, {frames: 30, rate: 0.35}, {frames: 15, rate: 2}]  (normal -> slow-mo -> fast)
 */
export const SpeedRamp: React.FC<{ src: string; startFrom?: number; parts: { frames: number; rate: number }[] }> = ({ src, startFrom = 0, parts }) => {
  let out = 0, srcPos = startFrom;
  return (
    <AbsoluteFill>
      {parts.map((p, i) => {
        const el = (
          <Sequence key={i} from={out} durationInFrames={p.frames}>
            <OffthreadVideo src={staticFile(src)} startFrom={Math.round(srcPos)} playbackRate={p.rate} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Sequence>
        );
        out += p.frames; srcPos += p.frames * p.rate;
        return el;
      })}
    </AbsoluteFill>
  );
};
