// Brand kit (Icy) + 3D coin + animated Lottie stickers.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Lottie, LottieAnimationData } from "@remotion/lottie";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { COLORS, fontFamily } from "./fx";
import { Sfx } from "./effects";

export const BRAND = {
  name: "ICY", handle: "@icyfusionpf", x: "@IcyFusion_", twitch: "IcyTrades", discord: "discord.gg/truetrading", pumpCode: "IcyFusion",
  colors: { primary: COLORS.yellow, win: COLORS.green, loss: COLORS.red, bg: "#06080c" }, font: fontFamily,
};

/** 0.9s intro sting: letters slam in, flash, bass hit. Put at the very start of long-form videos. */
export const IntroSting: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const letters = BRAND.name.split("");
  return (
    <AbsoluteFill style={{ background: BRAND.colors.bg, justifyContent: "center", alignItems: "center" }}>
      <Sfx name="imp_short_boom" at={10} volume={0.6} />
      <div style={{ display: "flex", gap: 10 }}>
        {letters.map((l, i) => {
          const s = spring({ frame: f - i * 3, fps, config: { damping: 9, stiffness: 300 } });
          return <span key={i} style={{ fontFamily, fontWeight: 900, fontSize: 260, color: i === 1 ? BRAND.colors.primary : "#fff",
            transform: `scale(${2.2 - 1.2 * s})`, opacity: s, display: "inline-block", textShadow: `0 0 50px ${BRAND.colors.primary}55` }}>{l}</span>;
        })}
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: interpolate(f, [10, 16], [0.7, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", bottom: "38%", fontFamily, fontWeight: 600, fontSize: 40, color: "#9aa4b2", letterSpacing: 10,
        opacity: interpolate(f, [12, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>TRUE TRADING</div>
    </AbsoluteFill>
  );
};

/** Name tag that slides in at the bottom-left ("Icy · memecoin trader"). */
export const LowerThird: React.FC<{ title?: string; subtitle?: string; y?: number }> = ({ title = "Icy", subtitle = "memecoin trader · True Trading", y = 1180 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 15 } });
  const bar = spring({ frame: f - 4, fps, config: { damping: 18 } });
  return (
    <div style={{ position: "absolute", left: 50, top: y, transform: `translateX(${(1 - s) * -600}px)`, fontFamily }}>
      <div style={{ height: 8, width: 120 * bar, background: BRAND.colors.primary, borderRadius: 4, marginBottom: 10 }} />
      <div style={{ background: "rgba(0,0,0,.78)", padding: "14px 26px", borderRadius: 14 }}>
        <div style={{ fontSize: 62, fontWeight: 900, color: "#fff" }}>{title}</div>
        <div style={{ fontSize: 32, fontWeight: 600, color: "#c9ced6" }}>{subtitle}</div>
      </div>
    </div>
  );
};

/** End card: follow + Discord banner + pump.fun code. */
export const EndCard: React.FC<{ showCode?: boolean }> = ({ showCode = true }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = (d: number) => spring({ frame: f - d, fps, config: { damping: 13 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, #1a2233, ${BRAND.colors.bg} 70%)`, justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 40, fontFamily }}>
      <div style={{ fontSize: 120, fontWeight: 900, color: "#fff", transform: `scale(${s(0)})` }}>FOLLOW</div>
      <div style={{ fontSize: 80, fontWeight: 900, color: BRAND.colors.primary, transform: `scale(${s(5)})` }}>{BRAND.handle}</div>
      <Img src={staticFile("brand/discord-banner-cut.png")} style={{ width: 640, transform: `translateY(${(1 - s(10)) * 200}px)`, opacity: s(10) }} />
      {showCode ? <div style={{ fontSize: 46, fontWeight: 600, color: "#c9ced6", opacity: s(16) }}>pump.fun code: <b style={{ color: BRAND.colors.win }}>{BRAND.pumpCode}</b></div> : null}
    </AbsoluteFill>
  );
};

/** Animated sticker from a Lottie JSON (tools/lottie_emoji.py). */
export const LottieSticker: React.FC<{ src: string; x: number; y: number; size: number; loop?: boolean }> = ({ src, x, y, size, loop = true }) => {
  const [data, setData] = useState<LottieAnimationData | null>(null);
  const [h] = useState(() => delayRender("lottie " + src));
  useEffect(() => { fetch(staticFile(src)).then((r) => r.json()).then((j) => { setData(j); continueRender(h); }); }, [src, h]);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 9, stiffness: 200 } });
  if (!data) return null;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${s})`, filter: "drop-shadow(0 14px 24px rgba(0,0,0,.45))" }}>
      <Lottie animationData={data} loop={loop} style={{ width: size, height: size }} />
    </div>
  );
};

/** Spinning 3D gold coin with a face texture (text or emoji), lit like metal. */
const CoinMesh: React.FC<{ label: string; color: string; spin: number }> = ({ label, color, spin }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(200, 180, 40, 256, 256, 280); grad.addColorStop(0, "#fff3b0"); grad.addColorStop(0.5, color); grad.addColorStop(1, "#8a6a00");
    g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 18; g.beginPath(); g.arc(256, 256, 220, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(60,40,0,.85)"; g.font = `900 ${label.length > 2 ? 150 : 230}px Inter, Arial Black, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(label, 256, 270);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [label, color]);
  return (
    <mesh rotation={[Math.PI / 2, 0, spin]}>
      <cylinderGeometry args={[1.6, 1.6, 0.22, 96]} />
      <meshStandardMaterial attach="material-0" color={color} metalness={0.9} roughness={0.25} />
      <meshStandardMaterial attach="material-1" map={tex} metalness={0.6} roughness={0.3} />
      <meshStandardMaterial attach="material-2" map={tex} metalness={0.6} roughness={0.3} />
    </mesh>
  );
};

export const Coin3D: React.FC<{ label?: string; color?: string; size?: number; x?: number; y?: number; speed?: number }> = ({
  label = "$", color = "#f5c518", size = 700, x = 540, y = 820, speed = 0.09,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 12 } });
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      <ThreeCanvas width={size} height={size} camera={{ position: [0, 0, 5.2], fov: 45 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 4, 5]} intensity={2.4} />
        <pointLight position={[-4, -2, 3]} intensity={30} color="#ffd36b" />
        <group scale={s} position={[0, Math.sin(f / 12) * 0.12, 0]}>
          <CoinMesh label={label} color={color} spin={f * speed} />
        </group>
      </ThreeCanvas>
    </div>
  );
};

/** 3D extruded-look title (layered text with depth + light sweep). Cheap, no WebGL needed. */
export const Text3D: React.FC<{ text: string; size?: number; color?: string; depth?: number; y?: number }> = ({ text, size = 200, color = COLORS.yellow, depth = 14, y = 0 }) => {
  const f = useCurrentFrame();
  const tilt = Math.sin(f / 25) * 8;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", perspective: 900, transform: `translateY(${y}px)` }}>
      <div style={{ position: "relative", transform: `rotateY(${tilt}deg) rotateX(10deg)`, transformStyle: "preserve-3d" }}>
        {Array.from({ length: depth }).map((_, i) => (
          <div key={i} style={{ position: i ? "absolute" : "relative", inset: 0, fontFamily, fontWeight: 900, fontSize: size, letterSpacing: -size * 0.03,
            color: i === depth - 1 ? color : `rgba(${80 - i * 3},${55 - i * 2},0,1)`, transform: `translateZ(${i * 2}px)` }}>{text}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

