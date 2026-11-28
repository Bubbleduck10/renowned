// Hype trade clip: a long screen recording of one trade squeezed to ~30s. The picture (bg.mp4) is already
// cut and sped up by a work/<video>.py script; this lays the real-time voice lines, a live market-cap
// ticker, fast-forward badges, BUY / ADDED / BONDED pops and a PnL count-up finale on top.
import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, Grain, fontFamily } from "./components/fx";
import { Sfx } from "./components/effects";
import { MusicTrack, voiceToRanges } from "./components/music";

type Word = { t: string; s: number; e: number };
export type HypeTradeProps = {
  bg: string; voice: string; total: number; kicker: string;
  pnlVideo?: string;          // real PnL bar cropped from the recording (replaces the modelled ticker)
  voiceClips: { a: number; b: number; out: number }[]; words: Word[];
  ticker: { t: number; sol: number; pct: number }[];
  ff: { s: number; e: number; speed: number }[];
  pops: { s: number; text: string; sub?: string; color?: "green" | "yellow" | "white"; sfx?: string; vol?: number }[];
  risers: { s: number; sfx: string; vol?: number }[];
  finale: { s: number; sol: number; pct: number; sfx?: string; vol?: number };
  song?: string | null; songStart?: number; songVolume?: number;
  chartAspect?: number;
};
const FPS = 30;
export const hypeTradeMetadata: CalculateMetadataFunction<HypeTradeProps> = ({ props }) => ({ durationInFrames: Math.round(props.total * FPS) });
const C = (c?: string) => (c === "yellow" ? COLORS.yellow : c === "white" ? "#fff" : COLORS.green);
const fmtK = (k: number) => (k >= 100 ? `$${Math.round(k)}K` : `$${k.toFixed(1)}K`);

/** Live PnL counter (SOL + %), interpolated between keyframes; red while it is falling. */
const Ticker: React.FC<{ ticker: HypeTradeProps["ticker"]; kicker: string; y: number }> = ({ ticker, kicker, y }) => {
  const now = useCurrentFrame() / FPS;
  const at = (t: number) => {
    if (t <= ticker[0].t) return ticker[0];
    for (let i = 0; i < ticker.length - 1; i++) {
      const a = ticker[i], b = ticker[i + 1];
      if (t >= a.t && t <= b.t) { const k = (t - a.t) / Math.max(0.001, b.t - a.t); return { t, sol: a.sol + (b.sol - a.sol) * k, pct: a.pct + (b.pct - a.pct) * k }; }
    }
    return ticker[ticker.length - 1];
  };
  const v = at(now), prev = at(Math.max(0, now - 0.25));
  const col = v.sol < prev.sol - 0.05 ? COLORS.red : COLORS.green;
  const sign = v.sol >= 0 ? "+" : "-";
  return (
    <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center" }}>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 30, letterSpacing: 5, color: COLORS.yellow, textShadow: "0 3px 12px #000" }}>{kicker}</div>
      <div style={{ fontFamily, fontWeight: 600, fontSize: 30, letterSpacing: 8, color: "#cfd3dc", marginTop: 22 }}>PnL</div>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 132, lineHeight: 1, color: col, letterSpacing: -3,
        textShadow: `0 0 40px ${col}66, 0 10px 30px rgba(0,0,0,.8)`, fontVariantNumeric: "tabular-nums" }}>{sign}{Math.abs(v.sol).toFixed(2)} SOL</div>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 64, color: "#fff", marginTop: 6, fontVariantNumeric: "tabular-nums", textShadow: "0 6px 20px #000" }}>{sign}{Math.abs(Math.round(v.pct))}%</div>
    </div>
  );
};

/** The real Axiom PnL bar (bought | sold | holding | PnL), zoomed, live with the footage. */
const RealPnl: React.FC<{ src: string; kicker: string; y: number }> = ({ src, kicker, y }) => {
  const { width: W } = useVideoConfig();
  const w = 1040, h = Math.round(1040 * 42 / 336);
  return (
    <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center" }}>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 30, letterSpacing: 5, color: COLORS.yellow, textShadow: "0 3px 12px #000" }}>{kicker}</div>
      <div style={{ fontFamily, fontWeight: 700, fontSize: 26, letterSpacing: 6, color: "#cfd3dc", margin: "34px 0 12px" }}>
        BOUGHT · SOLD · HOLDING · <span style={{ color: COLORS.green }}>PnL</span></div>
      <div style={{ position: "relative", left: (W - w) / 2, width: w, height: h, borderRadius: 18, overflow: "hidden",
        border: `2px solid ${COLORS.green}88`, boxShadow: `0 0 40px ${COLORS.green}44, 0 18px 40px rgba(0,0,0,.7)` }}>
        <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
    </div>
  );
};

const ThinCaptions: React.FC<{ words: Word[]; y: number }> = ({ words, y }) => {
  const now = useCurrentFrame() / FPS;
  let idx = words.findIndex((w) => now >= w.s && now < w.e);
  if (idx < 0) {
    let last = -1;
    for (let k = 0; k < words.length && words[k].e <= now; k++) last = k;
    if (last < 0 || now - words[last].e > 0.35) return null;
    idx = last;
  }
  const start = idx - (idx % 4);
  return (
    <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center", padding: "0 60px", boxSizing: "border-box" }}>
      {words.slice(start, start + 4).map((w, i) => (
        <span key={i} style={{ fontFamily, fontWeight: 600, fontSize: 56, textTransform: "lowercase", margin: "0 9px",
          color: start + i === idx ? COLORS.yellow : "#fff", textShadow: "0 3px 14px rgba(0,0,0,.9), 0 0 3px #000" }}>{w.t}</span>
      ))}
    </div>
  );
};

const Pop: React.FC<{ text: string; sub?: string; color: string; cy: number }> = ({ text, sub, color, cy }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 10, stiffness: 220 } });
  const out = f > 32 ? Math.max(0, 1 - (f - 32) / 6) : 1;
  return (
    <div style={{ position: "absolute", top: cy - 150, width: "100%", textAlign: "center", opacity: out, transform: `scale(${(0.6 + 0.4 * s) * out})` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: Math.min(210, 1350 / Math.max(4, text.length)), color, letterSpacing: -5,
        textShadow: `0 0 40px ${color}88, 0 14px 40px rgba(0,0,0,.85)`, WebkitTextStroke: "5px rgba(0,0,0,.55)" }}>{text}</div>
      {sub ? <div style={{ fontFamily, fontWeight: 800, fontSize: 58, color: "#fff", textShadow: "0 6px 24px #000", marginTop: -6 }}>{sub}</div> : null}
    </div>
  );
};

const FFBadge: React.FC<{ speed: number; len: number; x: number; y: number }> = ({ speed, len, x, y }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 5, len - 5, len], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const blink = 0.75 + 0.25 * Math.sin(f / 3);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: o, background: "rgba(0,0,0,.7)", borderRadius: 14, padding: "8px 18px",
      fontFamily, fontWeight: 900, fontSize: 40, color: "#fff", border: "2px solid rgba(255,255,255,.35)" }}>
      <span style={{ opacity: blink }}>▶▶</span> {Math.round(speed)}x
    </div>
  );
};

const Finale: React.FC<{ sol: number; pct: number; cy: number; len: number }> = ({ sol, pct, cy, len }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 13, stiffness: 140 } });
  const k = interpolate(f, [4, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  const glow = 0.5 + 0.5 * Math.sin(f / 5);
  return (
    <>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${0.55 * s})` }} />
      <div style={{ position: "absolute", top: cy - 230, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ transform: `scale(${0.75 + 0.25 * s})`, background: "rgba(10,14,20,.92)", borderRadius: 32, padding: "34px 70px 40px",
          border: `3px solid ${COLORS.green}`, boxShadow: `0 0 ${40 + 30 * glow}px ${COLORS.green}66, 0 30px 80px rgba(0,0,0,.7)`, textAlign: "center" }}>
          <div style={{ fontFamily, fontWeight: 800, fontSize: 34, letterSpacing: 8, color: "#cfd3dc" }}>DOLORES · PEAK PnL</div>
          <div style={{ fontFamily, fontWeight: 900, fontSize: 150, color: COLORS.green, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" }}>+{(sol * k).toFixed(2)} SOL</div>
          <div style={{ fontFamily, fontWeight: 900, fontSize: 92, color: "#fff", fontVariantNumeric: "tabular-nums" }}>+{Math.round(pct * k)}%</div>
        </div>
      </div>
    </>
  );
};

export const HypeTrade: React.FC<HypeTradeProps> = (p) => {
  const { width: W, fps } = useVideoConfig();
  const chartH = Math.round(W / (p.chartAspect ?? 1170 / 900));
  const chartY = 470, chartCy = chartY + chartH / 2;
  const total = Math.round(p.total * fps);
  const duck = voiceToRanges(p.words, fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#05070c" }}>
      <AbsoluteFill style={{ filter: "blur(16px) brightness(1.45) saturate(1.7) contrast(1.1)", transform: "scale(1.3)" }}>
        <OffthreadVideo src={staticFile(p.bg)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,.15) 24%, rgba(0,0,0,.15) 70%, rgba(0,0,0,.5) 100%)" }} />
      <div style={{ position: "absolute", top: chartY, left: 0, width: W, height: chartH, overflow: "hidden", boxShadow: "0 20px 50px rgba(0,0,0,.6)" }}>
        <OffthreadVideo src={staticFile(p.bg)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      {p.pnlVideo ? <RealPnl src={p.pnlVideo} kicker={p.kicker} y={130} /> : <Ticker ticker={p.ticker} kicker={p.kicker} y={110} />}
      {p.ff.map((x, i) => (
        <Sequence key={`f${i}`} from={Math.round(x.s * fps)} durationInFrames={Math.round((x.e - x.s) * fps)}>
          <FFBadge speed={x.speed} len={Math.round((x.e - x.s) * fps)} x={W - 230} y={chartY + 24} />
        </Sequence>
      ))}
      {p.voiceClips.map((v, i) => (
        <Sequence key={`v${i}`} from={Math.round(v.out * fps)} durationInFrames={Math.round((v.b - v.a) * fps)}>
          <Audio src={staticFile(p.voice)} startFrom={Math.round(v.a * fps)} volume={1.6} />
        </Sequence>
      ))}
      {p.pops.map((x, i) => (
        <Sequence key={`p${i}`} from={Math.round(x.s * fps)} durationInFrames={38}>
          <Pop text={x.text} sub={x.sub} color={C(x.color)} cy={chartCy} />
          {x.sfx ? <Sfx name={x.sfx as any} at={0} volume={x.vol ?? 0.4} /> : null}
        </Sequence>
      ))}
      {p.risers.map((x, i) => (
        <Sequence key={`r${i}`} from={Math.round(x.s * fps)}><Sfx name={x.sfx as any} at={0} volume={x.vol ?? 0.25} /></Sequence>
      ))}
      <Sequence from={Math.round(p.finale.s * fps)}>
        <Finale sol={p.finale.sol} pct={p.finale.pct} cy={chartCy} len={total - Math.round(p.finale.s * fps)} />
        {p.finale.sfx ? <Sfx name={p.finale.sfx as any} at={0} volume={p.finale.vol ?? 0.4} /> : null}
      </Sequence>
      <ThinCaptions words={p.words} y={chartY + chartH + 24} />
      <Img src={staticFile("brand/discord-banner-cut.png")} style={{ position: "absolute", left: (W - 440) / 2, top: chartY + chartH + 125, width: 440, opacity: 0.95 }} />
      {p.song ? <MusicTrack src={p.song} from={0} durationInFrames={total} songStartSec={p.songStart ?? 0} volume={p.songVolume ?? 0.32} duck={duck} duckTo={0.12} fadeIn={8} fadeOut={30} /> : null}
      <Grain opacity={0.035} />
    </AbsoluteFill>
  );
};

export const HYPE_TRADE_DEFAULT: HypeTradeProps = {
  bg: "drafts/v2-hype/bg.mp4", voice: "drafts/v2-hype/voice.wav", total: 3, kicker: "", voiceClips: [], words: [],
  ticker: [{ t: 0, sol: 0, pct: 0 }, { t: 3, sol: 1, pct: 10 }], ff: [], pops: [], risers: [], finale: { s: 2, sol: 1, pct: 1 },
};
