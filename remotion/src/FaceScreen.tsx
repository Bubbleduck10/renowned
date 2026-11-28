// Face cam + screen recording, vertical. The face cam is a full-width BOX across the top (never a bubble),
// the screen recording sits under it, and a blurred copy of the screen fills the rest so nothing is blank.
// Driven by a props.json from a work/<video>.py script: kept pieces (source time), captions, trade titles,
// keyword pop-ups and PnL cards (output time).
import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, Grain, fontFamily } from "./components/fx";
import { Sfx } from "./components/effects";
import { MusicTrack, voiceToRanges } from "./components/music";

type Word = { t: string; s: number; e: number };
export type FaceScreenProps = {
  face: string; screen: string; voice: string;   // face "" = no face cam: a header block sits on top instead
  header?: string; headerH?: number;
  faceAspect?: number;        // w/h of the face cam box (478/268 default)
  screenAspect?: number;      // w/h of the screen crop (1162/840 default)
  segments: { a: number; b: number }[]; words: Word[]; total: number; song?: string | null; songStart?: number; songVolume?: number;
  titles: { s: number; kicker: string; text: string; icon?: string; sfx?: string; vol?: number }[];
  keywords: { s: number; text: string; sfx?: string; vol?: number }[];
  cards: { s: number; dur: number; img: string; kind?: "pnl" | "photo"; sfx?: string; vol?: number }[];
};

const FPS = 30;
export const faceScreenMetadata: CalculateMetadataFunction<FaceScreenProps> = ({ props }) => ({ durationInFrames: Math.max(30, Math.round(props.total * FPS)) });

/** Captions: thin, lowercase, a few words at a time, the spoken word highlighted. */
const ThinCaptions: React.FC<{ words: Word[]; y: number }> = ({ words, y }) => {
  const f = useCurrentFrame();
  const now = f / FPS;
  let idx = words.findIndex((w) => now >= w.s && now < w.e);
  if (idx < 0) { // between words: keep the last one up briefly
    let last = -1;
    for (let k = 0; k < words.length && words[k].e <= now; k++) last = k;
    if (last < 0 || now - words[last].e > 0.4) return null;
    idx = last;
  }
  const start = idx - (idx % 4);
  const chunk = words.slice(start, start + 4);
  return (
    <div style={{ position: "absolute", top: y, width: "100%", textAlign: "center", padding: "0 60px", boxSizing: "border-box" }}>
      {chunk.map((w, i) => (
        <span key={i} style={{ fontFamily, fontWeight: 600, fontSize: 54, textTransform: "lowercase", margin: "0 9px",
          color: start + i === idx ? COLORS.yellow : "#fff", textShadow: "0 3px 14px rgba(0,0,0,.9), 0 0 3px #000" }}>{w.t}</span>
      ))}
    </div>
  );
};

const Title: React.FC<{ kicker: string; text: string; icon?: string; y: number }> = ({ kicker, text, icon, y }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 13, stiffness: 180 } });
  const out = interpolate(f, [62, 72], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: y, width: "100%", display: "flex", justifyContent: "center", opacity: out }}>
      <div style={{ transform: `translateY(${(1 - s) * -40}px) scale(${0.85 + 0.15 * s})`, background: "rgba(8,10,16,.82)", borderRadius: 22,
        padding: "14px 34px 18px", border: `2px solid ${COLORS.yellow}55`, textAlign: "center", boxShadow: "0 14px 40px rgba(0,0,0,.6)" }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 30, letterSpacing: 6, color: COLORS.yellow }}>{kicker}</div>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 78, color: "#fff", lineHeight: 1.05, display: "flex", alignItems: "center", gap: 18, justifyContent: "center" }}>
          {text}{icon ? <Img src={staticFile(icon)} style={{ width: 74, height: 74 }} /> : null}</div>
      </div>
    </div>
  );
};

/** No-face-cam layout: the video's hook question stays up top the whole time (below TikTok's top bar). */
const Header: React.FC<{ text: string; h: number }> = ({ text, h }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 15, stiffness: 140 } });
  return (
    <div style={{ position: "absolute", top: 0, height: h, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", paddingTop: 90, boxSizing: "border-box" }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 74, lineHeight: 1.04, color: "#fff", textAlign: "center", padding: "0 70px", letterSpacing: -1,
        textShadow: "0 6px 26px rgba(0,0,0,.85), 0 0 3px #000", transform: `translateY(${(1 - s) * -30}px)`, opacity: s }}
        dangerouslySetInnerHTML={{ __html: text }} />
    </div>
  );
};

const Keyword: React.FC<{ text: string; cy: number }> = ({ text, cy }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: FPS, config: { damping: 9, stiffness: 230 } });
  const out = f > 30 ? Math.max(0, 1 - (f - 30) / 6) : 1;
  const money = /[$x]|SOL|K$/i.test(text);
  return (
    <div style={{ position: "absolute", top: cy - 130, width: "100%", textAlign: "center", fontFamily, fontWeight: 900, fontSize: Math.min(250, 1500 / Math.max(3, text.length)),
      color: money ? COLORS.green : "#fff", transform: `scale(${(0.55 + 0.45 * s) * out})`, opacity: out, letterSpacing: -6,
      textShadow: `0 0 36px ${COLORS.green}99, 0 14px 40px rgba(0,0,0,.85)`, WebkitTextStroke: "5px rgba(0,0,0,.6)" }}>{text}</div>
  );
};

const Card: React.FC<{ img: string; dur: number; cy: number; photo?: boolean; maxH: number }> = ({ img, dur, cy, photo, maxH }) => {
  const f = useCurrentFrame();
  const n = Math.round(dur * FPS);
  const s = spring({ frame: f, fps: FPS, config: { damping: 12, stiffness: 160 } });
  const out = interpolate(f, [n - 8, n], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const drift = interpolate(f, [0, n], [1, 1.04]);
  return (
    <>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${0.5 * Math.min(s, out)})` }} />
      <div style={{ position: "absolute", top: cy - maxH / 2, height: maxH, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", opacity: out }}>
        <Img src={staticFile(img)} style={{ maxWidth: 960, maxHeight: maxH, borderRadius: photo ? 20 : 26,
          boxShadow: photo ? "0 0 0 3px rgba(255,255,255,.85), 0 30px 80px rgba(0,0,0,.75)" : `0 0 0 3px ${COLORS.green}66, 0 30px 80px rgba(0,0,0,.75)`,
          transform: `scale(${(0.7 + 0.3 * s) * drift}) rotate(${(1 - s) * -4}deg)` }} />
      </div>
    </>
  );
};

export const FaceScreen: React.FC<FaceScreenProps> = (p) => {
  const { width: W, fps } = useVideoConfig();
  const faceH = p.face ? Math.round(W / (p.faceAspect ?? 478 / 268)) : (p.headerH ?? 380);
  const screenH = Math.round(W / (p.screenAspect ?? 1162 / 840));
  const screenY = faceH, screenCy = screenY + screenH / 2;
  let t = 0;
  const pieces = p.segments.map((s) => { const from = Math.round(t * fps); t += s.b - s.a; return { ...s, from, len: Math.round(t * fps) - from }; });
  const total = Math.round(p.total * fps);
  const duck = voiceToRanges(p.words, fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#05070c" }}>
      {pieces.map((s, i) => {
        const startFrom = Math.round(s.a * fps);
        return (
          <Sequence key={i} from={s.from} durationInFrames={s.len}>
            <PieceVideo src={p.screen} startFrom={startFrom} len={s.len} kind="bg" />
            <div style={{ position: "absolute", top: screenY, left: 0, width: W, height: screenH, overflow: "hidden" }}>
              <PieceVideo src={p.screen} startFrom={startFrom} len={s.len} kind="screen" />
            </div>
            {p.face ? <div style={{ position: "absolute", top: 0, left: 0, width: W, height: faceH, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,.6)" }}>
              <PieceVideo src={p.face} startFrom={startFrom} len={s.len} kind="face" />
            </div> : null}
            <Audio src={staticFile(p.voice)} startFrom={startFrom} />
          </Sequence>
        );
      })}
      {p.header ? <Header text={p.header} h={faceH} /> : null}
      <div style={{ position: "absolute", top: faceH - 2, left: 0, width: W, height: 4, background: `linear-gradient(90deg, transparent, ${COLORS.yellow}aa, transparent)` }} />
      {p.titles.map((x, i) => (
        <Sequence key={`t${i}`} from={Math.round(x.s * fps)} durationInFrames={72}>
          <Title kicker={x.kicker} text={x.text} icon={x.icon} y={screenY + 30} />
          {x.sfx ? <Sfx name={x.sfx as any} at={0} volume={x.vol ?? 0.5} /> : null}
        </Sequence>
      ))}
      {p.cards.map((c, i) => (
        <Sequence key={`c${i}`} from={Math.round(c.s * fps)} durationInFrames={Math.round(c.dur * fps)}>
          <Card img={c.img} dur={c.dur} cy={screenCy} photo={c.kind === "photo"} maxH={screenH - 40} />
          {c.sfx ? <Sfx name={c.sfx as any} at={0} volume={c.vol ?? 0.5} /> : null}
        </Sequence>
      ))}
      {p.keywords.map((k, i) => (
        <Sequence key={`k${i}`} from={Math.round(k.s * fps)} durationInFrames={36}>
          <Keyword text={k.text} cy={screenCy} />
          {k.sfx ? <Sfx name={k.sfx as any} at={0} volume={k.vol ?? 0.45} /> : null}
        </Sequence>
      ))}
      <ThinCaptions words={p.words} y={screenY + screenH + 22} />
      <Img src={staticFile("brand/discord-banner-cut.png")} style={{ position: "absolute", left: (W - 440) / 2, top: screenY + screenH + 120, width: 440, opacity: 0.95 }} />
      {p.song ? <MusicTrack src={p.song} from={0} durationInFrames={total} songStartSec={p.songStart ?? 0} volume={p.songVolume ?? 0.3} duck={duck} duckTo={0.07} fadeIn={15} fadeOut={45} /> : null}
      <Grain opacity={0.035} />
    </AbsoluteFill>
  );
};

/** One kept piece of a source video, with a slow steady push-in (no fast pans). */
const PieceVideo: React.FC<{ src: string; startFrom: number; len: number; kind: "bg" | "screen" | "face" }> = ({ src, startFrom, len, kind }) => {
  const f = useCurrentFrame();
  const z = kind === "screen" ? interpolate(f, [0, len], [1.0, 1.05]) : kind === "face" ? interpolate(f, [0, len], [1.0, 1.03]) : 1.25;
  const style: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})`, transformOrigin: kind === "screen" ? "40% 45%" : "50% 40%" };
  const v = <OffthreadVideo src={staticFile(src)} startFrom={startFrom} muted style={style} />;
  if (kind === "bg") return <AbsoluteFill style={{ filter: "blur(14px) brightness(1.5) saturate(1.7) contrast(1.1)" }}>{v}</AbsoluteFill>;
  return v;
};

export const FACE_SCREEN_DEFAULT: FaceScreenProps = {
  face: "drafts/v1-launch/face.mp4", screen: "drafts/v1-launch/screen.mp4", voice: "drafts/v1-launch/voice.wav",
  segments: [{ a: 12.2, b: 15 }], words: [], total: 2.8, song: null, titles: [], keywords: [], cards: [],
};
