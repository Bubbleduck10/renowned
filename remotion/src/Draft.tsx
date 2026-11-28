// Auto first-draft compositions, driven by tools/make_draft.py's props.json.
// One component, three formats (9:16, 16:9, 1:1). Landscape footage in a vertical frame (or the
// reverse) uses "blur fill": the same shot blurred behind, the sharp shot slightly zoomed in front.
import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, Grain, KineticText, Vignette, fontFamily } from "./components/fx";
import { BoxCaptions, Sfx } from "./components/effects";
import { MusicTrack, voiceToRanges } from "./components/music";

export type DraftProps = {
  name: string; src: string; voice: string; srcW: number; srcH: number;
  segments: { a: number; b: number }[]; words: { t: string; s: number; e: number }[];
  keywords: { s: number; text: string }[]; total: number; song?: string | null; hook?: string;
  track?: { t: number; cx: number; cy: number }[];  // optional face track (normalised 0-1) from tools/face_track.py
};

const FPS = 30;
export const draftMetadata: CalculateMetadataFunction<DraftProps> = ({ props }) => ({ durationInFrames: Math.max(30, Math.round(props.total * FPS)) });

const POP_SFX = ["pop_hard", "bass_hit", "pop_light", "imp_quick_zoom"] as const;

const KeywordPop: React.FC<{ text: string; w: number; h: number }> = ({ text, w, h }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 10, stiffness: 220 } });
  const out = f > 28 ? Math.max(0, 1 - (f - 28) / 6) : 1;
  const size = Math.min(w * 0.3, (w * 1.6) / Math.max(3, text.length));
  const money = text.startsWith("$") || text.endsWith("x") || text.endsWith("%");
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `translateY(${-h * 0.08}px)` }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: size, color: money ? COLORS.green : text === "0" ? COLORS.red : "#fff",
        transform: `scale(${(0.6 + 0.4 * s) * out})`, opacity: out, letterSpacing: -size * 0.03,
        textShadow: `0 0 30px ${money ? COLORS.green + "99" : "rgba(0,0,0,.6)"}, 0 12px 40px rgba(0,0,0,.8)`, WebkitTextStroke: "4px rgba(0,0,0,.65)" }}>
        {text}
      </div>
    </AbsoluteFill>
  );
};

/** The footage for one kept piece, framed for the output aspect. */
const Footage: React.FC<{ p: DraftProps; startFrom: number }> = ({ p, startFrom }) => {
  const { width: W, height: H } = useVideoConfig();
  const f = useCurrentFrame();
  const srcLandscape = p.srcW > p.srcH, outLandscape = W > H;
  const video = (style: React.CSSProperties) => (
    <OffthreadVideo src={staticFile(p.src)} startFrom={startFrom} muted style={{ width: "100%", height: "100%", ...style }} />
  );
  if (p.track && p.track.length && srcLandscape && !outLandscape) {
    // face-tracked crop: follow the (smoothed) face centre
    const t = (startFrom + f) / FPS;
    let k = p.track.findIndex((x) => x.t >= t); if (k < 0) k = p.track.length - 1;
    const cx = p.track[k].cx;
    const vw = (p.srcW / p.srcH) * H;          // video width when scaled to output height
    const left = Math.min(0, Math.max(W - vw, W / 2 - cx * vw));
    return <AbsoluteFill style={{ overflow: "hidden" }}><div style={{ position: "absolute", left, top: 0, width: vw, height: H }}>{video({ objectFit: "cover" })}</div></AbsoluteFill>;
  }
  if (srcLandscape === outLandscape) return <AbsoluteFill>{video({ objectFit: "cover" })}</AbsoluteFill>;
  // blur fill
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: "blur(14px) brightness(1.45) saturate(1.6) contrast(1.1)", transform: "scale(1.1)" }}>{video({ objectFit: "cover" })}</AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: outLandscape ? "auto" : "100%", height: outLandscape ? "100%" : "auto", aspectRatio: `${p.srcW} / ${p.srcH}`,
          transform: `scale(${outLandscape ? 1.0 : 1.32})`, overflow: "hidden",
          // feather the edges so the blur melts into the sharp shot (no hard line, no dark band)
          WebkitMaskImage: outLandscape ? "linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)"
                                        : "linear-gradient(180deg, transparent 0%, #000 14%, #000 86%, transparent 100%)",
          maskImage: outLandscape ? "linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%)"
                                  : "linear-gradient(180deg, transparent 0%, #000 14%, #000 86%, transparent 100%)" }}>
          {video({ objectFit: "cover" })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Draft: React.FC<DraftProps> = (p) => {
  const { width: W, height: H, fps } = useVideoConfig();
  const vertical = H > W;
  let t = 0;
  const pieces = p.segments.map((s) => { const from = Math.round(t * fps); t += s.b - s.a; return { ...s, from, len: Math.round(t * fps) - from }; });
  const duck = voiceToRanges(p.words, fps);
  const total = Math.round(p.total * fps);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {pieces.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.len}>
          <Footage p={p} startFrom={Math.round(s.a * fps)} />
          <Audio src={staticFile(p.voice)} startFrom={Math.round(s.a * fps)} />
        </Sequence>
      ))}
      <Vignette strength={0.35} />
      {p.keywords.map((k, i) => (
        <Sequence key={`k${i}`} from={Math.round(k.s * fps)} durationInFrames={34}>
          <KeywordPop text={k.text} w={W} h={H} />
          <Sfx name={POP_SFX[i % POP_SFX.length]} at={0} volume={0.45} />
        </Sequence>
      ))}
      {p.hook ? (
        <Sequence durationInFrames={Math.min(75, total)}>
          <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.75) 0%, transparent 40%)" }} />
          <KineticText text={p.hook} size={vertical ? 96 : 84} color={COLORS.yellow} y={vertical ? -620 : -330} />
        </Sequence>
      ) : null}
      <BoxCaptions words={p.words} y={vertical ? 1250 : H - 300} />
      {p.song ? <MusicTrack src={p.song} from={0} durationInFrames={total} volume={0.35} duck={duck} duckTo={0.08} fadeIn={20} fadeOut={45} /> : null}
      {vertical ? <BannerSmall y={1452} /> : <BannerSmall y={H - 150} small corner />}
      <Grain opacity={0.04} />
    </AbsoluteFill>
  );
};

const BannerSmall: React.FC<{ y: number; small?: boolean; corner?: boolean }> = ({ y, small, corner }) => {
  const { width: W } = useVideoConfig();
  const w = small ? 340 : 460;
  return <img src={staticFile("brand/discord-banner-cut.png")} style={{ position: "absolute", left: corner ? W - w - 40 : (W - w) / 2, top: y, width: w, opacity: 0.95 }} />;
};

export const DRAFT_DEFAULT: DraftProps = {
  name: "empty", src: "clips/screen_chart.mp4", voice: "voice/demo_voice.wav", srcW: 1080, srcH: 1920,
  segments: [{ a: 0, b: 3 }], words: [], keywords: [], total: 3, song: null, hook: "",
};
