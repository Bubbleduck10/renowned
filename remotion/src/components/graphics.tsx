// Graphics library v3 — images/stickers, particles, UI mockups, chart + text treatments.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, fontFamily } from "./fx";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ───────────────────────── images ─────────────────────────

/** Cut-out image as a TikTok sticker: thick white outline, bounces in with a tilt, gentle wobble. */
export const Sticker: React.FC<{ src: string; x: number; y: number; width: number; rotate?: number; durationInFrames?: number }> = ({
  src, x, y, width, rotate = -6, durationInFrames = 9999,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 9, stiffness: 180 } });
  const out = interpolate(f, [durationInFrames - 6, durationInFrames], [1, 0], clamp);
  const wob = Math.sin(f / 9) * 2.5;
  const o = 8; // outline thickness
  const outline = [[o, 0], [-o, 0], [0, o], [0, -o], [o * 0.7, o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, -o * 0.7]]
    .map(([dx, dy]) => `drop-shadow(${dx}px ${dy}px 0 #fff)`).join(" ");
  return (
    <Img src={staticFile(src)} style={{
      position: "absolute", left: x - width / 2, top: y, width,
      transform: `translateY(-50%) scale(${s * out}) rotate(${rotate + wob + (1 - s) * -25}deg)`,
      filter: `${outline} drop-shadow(0 18px 30px rgba(0,0,0,.55))`,
    }} />
  );
};

/** Photo as a floating rounded card that slides up (good for "receipts", screenshots, news). */
export const ImageCard: React.FC<{ src: string; x?: number; y?: number; width?: number; caption?: string; rotate?: number }> = ({
  src, x = 540, y = 820, width = 780, caption, rotate = 3,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  return (
    <div style={{
      position: "absolute", left: x - width / 2, top: y, width, transform: `translateY(${-50 + (1 - s) * 40}%) rotate(${rotate * s}deg)`,
      opacity: s, background: "#fff", padding: 18, paddingBottom: caption ? 70 : 18, borderRadius: 22, boxShadow: "0 40px 90px rgba(0,0,0,.6)",
    }}>
      <Img src={staticFile(src)} style={{ width: "100%", borderRadius: 12, display: "block" }} />
      {caption ? <div style={{ position: "absolute", bottom: 16, width: "calc(100% - 36px)", textAlign: "center", fontFamily, fontWeight: 900, fontSize: 40, color: "#111" }}>{caption}</div> : null}
    </div>
  );
};

/** Full-screen photo with a slow Ken Burns push (as B-roll). */
export const KenBurns: React.FC<{ src: string; durationInFrames: number; from?: number; to?: number }> = ({ src, durationInFrames, from = 1.05, to = 1.18 }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, durationInFrames], [from, to]);
  return <AbsoluteFill style={{ overflow: "hidden" }}><Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${s})` }} /></AbsoluteFill>;
};

// ───────────────────────── particles ─────────────────────────

/** Money / emoji rain: icons fall, spin and sway. */
export const IconRain: React.FC<{ icon?: string; count?: number; size?: number; seed?: string }> = ({ icon = "icons/banknote.png", count = 26, size = 150, seed = "rain" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const x = random(`${seed}x${i}`) * 1080;
        const speed = 14 + random(`${seed}v${i}`) * 16;
        const delay = random(`${seed}d${i}`) * 25;
        const y = -200 + (f - delay) * speed;
        const rot = (f - delay) * (random(`${seed}r${i}`) * 8 - 4);
        const sway = Math.sin((f + i * 10) / 8) * 30;
        const sz = size * (0.6 + random(`${seed}s${i}`) * 0.6);
        return f < delay ? null : (
          <Img key={i} src={staticFile(icon)} style={{ position: "absolute", left: x + sway - sz / 2, top: y, width: sz, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 8px 12px rgba(0,0,0,.4))" }} />
        );
      })}
    </AbsoluteFill>
  );
};

/** Confetti burst from the top. */
export const Confetti: React.FC<{ count?: number; seed?: string }> = ({ count = 120, seed = "conf" }) => {
  const f = useCurrentFrame();
  const cols = [COLORS.yellow, COLORS.green, "#4D9FFF", "#FF5BD1", "#fff", "#FF8A3D"];
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const vx = (random(`${seed}vx${i}`) - 0.5) * 34;
        const vy = 10 + random(`${seed}vy${i}`) * 26;
        const x = 540 + vx * f;
        const y = -40 + vy * f + 0.6 * f * f * 0.5 - 18 * f * random(`${seed}up${i}`);
        const r = f * (random(`${seed}r${i}`) * 30 - 15);
        const w = 16 + random(`${seed}w${i}`) * 18;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: w, height: w * 0.45, background: cols[i % cols.length], transform: `rotate(${r}deg) rotateY(${f * 20 + i}deg)`, borderRadius: 3 }} />;
      })}
    </AbsoluteFill>
  );
};

/** Spark burst at a point (impact accent). */
export const Sparks: React.FC<{ x: number; y: number; count?: number; color?: string; seed?: string }> = ({ x, y, count = 28, color = COLORS.yellow, seed = "sp" }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const o = interpolate(f, [8, 20], [1, 0], clamp);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o, filter: `drop-shadow(0 0 8px ${color})` }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2 + random(`${seed}${i}`) * 0.3;
        const d = 380 * p * (0.6 + random(`${seed}d${i}`) * 0.6);
        const len = 60 * (1 - p) + 10;
        const x1 = x + Math.cos(a) * d, y1 = y + Math.sin(a) * d;
        return <line key={i} x1={x1} y1={y1} x2={x1 - Math.cos(a) * len} y2={y1 - Math.sin(a) * len} stroke={color} strokeWidth={7} strokeLinecap="round" />;
      })}
    </svg>
  );
};

/** Expanding shockwave ring from a point. */
export const Shockwave: React.FC<{ x: number; y: number; color?: string }> = ({ x, y, color = "#fff" }) => {
  const f = useCurrentFrame();
  const r = interpolate(f, [0, 16], [20, 900], { ...clamp, easing: Easing.out(Easing.cubic) });
  const o = interpolate(f, [0, 16], [0.9, 0], clamp);
  return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={interpolate(f, [0, 16], [40, 4], clamp)} opacity={o} /></svg>;
};

/** Anime speed lines rushing to the centre (hype moment). */
export const SpeedLines: React.FC<{ x?: number; y?: number; count?: number; opacity?: number }> = ({ x = 540, y = 900, count = 70, opacity = 0.75 }) => {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity, mixBlendMode: "screen" }}>
      {Array.from({ length: count }).map((_, i) => {
        const a = random(`sl${i}`) * Math.PI * 2;
        const flick = random(`sl${i}-${Math.floor(f / 2)}`) > 0.35;
        if (!flick) return null;
        const r1 = 360 + random(`r1${i}`) * 200, r2 = 1500;
        const w = 3 + random(`w${i}`) * 9;
        return <line key={i} x1={x + Math.cos(a) * r1} y1={y + Math.sin(a) * r1} x2={x + Math.cos(a) * r2} y2={y + Math.sin(a) * r2} stroke="#fff" strokeWidth={w} />;
      })}
    </svg>
  );
};

// ───────────────────────── UI mockups ─────────────────────────

/** iPhone-style push notification dropping in from the top. */
export const NotificationPop: React.FC<{ app?: string; title: string; body: string; icon?: string; y?: number }> = ({
  app = "pump.fun", title, body, icon = "icons/money_bag.png", y = 170,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 15, stiffness: 170 } });
  return (
    <div style={{
      position: "absolute", left: 40, right: 40, top: y - (1 - s) * 260, display: "flex", gap: 24, alignItems: "center",
      background: "rgba(30,30,32,0.88)", backdropFilter: "blur(20px)", borderRadius: 44, padding: "28px 32px", boxShadow: "0 20px 60px rgba(0,0,0,.5)",
      fontFamily, color: "#fff",
    }}>
      <div style={{ width: 100, height: 100, borderRadius: 24, background: "#2b2d31", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Img src={staticFile(icon)} style={{ width: 72 }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: "#aaa", fontWeight: 600 }}><span>{app.toUpperCase()}</span><span>now</span></div>
        <div style={{ fontSize: 40, fontWeight: 900, marginTop: 4 }}>{title}</div>
        <div style={{ fontSize: 36, fontWeight: 600, color: "#ddd", marginTop: 2 }}>{body}</div>
      </div>
    </div>
  );
};

/** Tweet-style card (use for your own posts / quotes). */
export const TweetCard: React.FC<{ name: string; handle: string; text: string; avatar?: string; likes?: string; y?: number }> = ({
  name, handle, text, avatar = "icons/crown.png", likes = "4,812", y = 760,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 13 } });
  return (
    <div style={{
      position: "absolute", left: 60, right: 60, top: y, transform: `translateY(-50%) scale(${0.8 + 0.2 * s})`, opacity: s,
      background: "#000", border: "2px solid #2f3336", borderRadius: 34, padding: 40, fontFamily, color: "#e7e9ea", boxShadow: "0 30px 80px rgba(0,0,0,.6)",
    }}>
      <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
        <div style={{ width: 96, height: 96, borderRadius: "50%", background: "#1d1f23", display: "flex", alignItems: "center", justifyContent: "center" }}><Img src={staticFile(avatar)} style={{ width: 66 }} /></div>
        <div><div style={{ fontWeight: 900, fontSize: 40 }}>{name}</div><div style={{ fontSize: 34, color: "#71767b" }}>{handle}</div></div>
      </div>
      <div style={{ fontSize: 46, fontWeight: 600, marginTop: 26, lineHeight: 1.3 }}>{text}</div>
      <div style={{ fontSize: 32, color: "#71767b", marginTop: 26 }}>♥ {likes}</div>
    </div>
  );
};

/** Scrolling price ticker tape (top or bottom band). */
export const TickerTape: React.FC<{ items: { sym: string; chg: string; up: boolean }[]; y?: number; speed?: number }> = ({ items, y = 0, speed = 6 }) => {
  const f = useCurrentFrame();
  const row = [...items, ...items, ...items];
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, height: 86, background: "rgba(0,0,0,.82)", borderBottom: `3px solid ${COLORS.yellow}`, overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 60, whiteSpace: "nowrap", transform: `translateX(${-(f * speed) % (items.length * 330)}px)`, alignItems: "center", height: 86, paddingLeft: 30 }}>
        {row.map((it, i) => (
          <span key={i} style={{ fontFamily, fontWeight: 900, fontSize: 42, color: "#fff" }}>
            ${it.sym} <span style={{ color: it.up ? COLORS.green : COLORS.red }}>{it.up ? "▲" : "▼"} {it.chg}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

/** A price chart that draws itself (line + glow + gradient fill). */
export const DrawChart: React.FC<{ points: number[]; frames?: number; color?: string; y?: number; height?: number }> = ({
  points, frames = 40, color = COLORS.green, y = 620, height = 700,
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const max = Math.max(...points), min = Math.min(...points);
  const W = 980, x0 = 50;
  const pts = points.map((v, i) => [x0 + (i / (points.length - 1)) * W, y + height - ((v - min) / (max - min || 1)) * height]);
  const d = pts.map(([x, yy], i) => `${i ? "L" : "M"}${x},${yy}`).join(" ");
  const visW = x0 + W * p;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.45} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient>
        <clipPath id="cc"><rect x={0} y={0} width={visW} height={1920} /></clipPath>
      </defs>
      <g clipPath="url(#cc)">
        <path d={`${d} L${x0 + W},${y + height} L${x0},${y + height} Z`} fill="url(#cg)" />
        <path d={d} fill="none" stroke={color} strokeWidth={10} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 14px ${color})` }} />
      </g>
    </svg>
  );
};

// ───────────────────────── text treatments ─────────────────────────

/** Big text with a light shine sweeping across it. */
export const ShineText: React.FC<{ text: string; size?: number; color?: string; y?: number }> = ({ text, size = 200, color = COLORS.yellow, y = 0 }) => {
  const f = useCurrentFrame();
  const pos = interpolate(f % 45, [0, 30], [-60, 160], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${y}px)` }}>
      <div style={{
        fontFamily, fontWeight: 900, fontSize: size, letterSpacing: -size * 0.03,
        backgroundImage: `linear-gradient(110deg, ${color} ${pos - 12}%, #ffffff ${pos}%, ${color} ${pos + 12}%)`,
        WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: "drop-shadow(0 10px 30px rgba(0,0,0,.7))",
      }}>{text}</div>
    </AbsoluteFill>
  );
};

/** Neon sign text with flicker. */
export const NeonText: React.FC<{ text: string; size?: number; color?: string; y?: number }> = ({ text, size = 170, color = "#ff3df2", y = 0 }) => {
  const f = useCurrentFrame();
  const flick = random(`neon${Math.floor(f / 3)}`) > 0.93 ? 0.35 : 1;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${y}px)` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: size, color: "#fff", opacity: flick,
        textShadow: `0 0 8px #fff, 0 0 20px ${color}, 0 0 45px ${color}, 0 0 90px ${color}, 0 0 140px ${color}` }}>{text}</div>
    </AbsoluteFill>
  );
};

/** Comic "POW" starburst with text. */
export const ComicBurst: React.FC<{ text?: string; x?: number; y?: number; color?: string; size?: number }> = ({ text = "POW!", x = 540, y = 820, color = COLORS.yellow, size = 520 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 7, stiffness: 260 } });
  const n = 16, R = size / 2, r = R * 0.68;
  const star = Array.from({ length: n * 2 }).map((_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : R * (0.9 + 0.1 * Math.sin(i * 3));
    return `${size / 2 + Math.cos(a) * rr},${size / 2 + Math.sin(a) * rr}`;
  }).join(" ");
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${s}) rotate(${(1 - s) * 30 - 6}deg)` }}>
      <svg width={size} height={size} style={{ position: "absolute" }}><polygon points={star} fill={color} stroke="#000" strokeWidth={10} strokeLinejoin="round" /></svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontWeight: 900, fontSize: size * 0.22, color: "#000", transform: "rotate(-6deg)" }}>{text}</div>
    </div>
  );
};

/** Magnifier lens: shows `children` zoomed inside a circle at (x, y). Render the same footage as children. */
export const Magnifier: React.FC<{ x: number; y: number; r?: number; zoom?: number; children: React.ReactNode }> = ({ x, y, r = 230, zoom = 2.2, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 13 } });
  return (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", overflow: "hidden", transform: `scale(${s})`, border: "10px solid #fff", boxShadow: "0 25px 60px rgba(0,0,0,.6)" }}>
      <div style={{ position: "absolute", width: 1080, height: 1920, left: -x * zoom + r, top: -y * zoom + r, transform: `scale(${zoom})`, transformOrigin: "0 0" }}>
        {children}
      </div>
    </div>
  );
};

/**
 * Text behind the person: original video -> big text -> transparent cut-out of the person on top.
 * `cutout` = the .webm made by tools/cutout_video.py from the same clip (same start).
 */
export const TextBehind: React.FC<{ video: string; cutout: string; text: string; startFrom?: number; color?: string; size?: number; y?: number }> = ({
  video, cutout, text, startFrom = 0, color = "#fff", size = 300, y = 0,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14, stiffness: 120 } });
  return (
    <AbsoluteFill>
      <AbsoluteFill><OffthreadVideo src={staticFile(video)} startFrom={startFrom} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${y + (1 - s) * 80}px)` }}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: size, lineHeight: 0.9, color, opacity: s, textAlign: "center", letterSpacing: -size * 0.04, textShadow: "0 10px 40px rgba(0,0,0,.35)" }}>{text}</div>
      </AbsoluteFill>
      {/* must be its own positioned layer, or the browser paints it under the absolutely-positioned text */}
      <AbsoluteFill><OffthreadVideo src={staticFile(cutout)} startFrom={startFrom} transparent muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /></AbsoluteFill>
    </AbsoluteFill>
  );
};
