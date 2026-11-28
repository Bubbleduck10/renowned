// Reference reel #4: the "pro" features — auto draft, text-behind-you, face tracking, grades,
// speed ramp, live coin chart, PnL card, brand kit, 3D, animated stickers, thumbnails.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile } from "remotion";
import { COLORS, Grain, fontFamily } from "./components/fx";
import { Grade, ProgressBar, SpeedRamp, SplitScreen } from "./components/effects";
import { TextBehind } from "./components/graphics";
import { Coin3D, IntroSting, LottieSticker, LowerThird, Text3D } from "./components/brand";
import { CoinChart, PnLCard } from "./CoinChart";

const ITEM = 96;
const V: React.FC<{ src: string; start?: number; muted?: boolean }> = ({ src, start = 0, muted = true }) => (
  <OffthreadVideo src={staticFile(src)} startFrom={start} muted={muted} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
);
const Label: React.FC<{ n: number; name: string; how: string }> = ({ n, name, how }) => (
  <div style={{ position: "absolute", top: 110, width: "100%", textAlign: "center", zIndex: 20 }}>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 30, color: COLORS.yellow, letterSpacing: 4 }}>PRO {String(n).padStart(2, "0")}</div>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 76, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,.85)" }}>{name}</div>
    <div style={{ fontFamily, fontWeight: 600, fontSize: 32, color: "#ddd", textShadow: "0 4px 20px #000", padding: "0 60px" }}>{how}</div>
  </div>
);
type Item = { name: string; how: string; render: () => React.ReactNode };
const ITEMS: Item[] = [
  { name: "AUTO FIRST DRAFT", how: "raw clip → cut, captions, pop-ups, music (make_draft.py)", render: () => <V src="clips/draft_sample.mp4" muted={false} /> },
  { name: "TEXT BEHIND YOU", how: "you cut out of every frame (cutout_video.py)", render: () => <TextBehind video="stock/influencer.mp4" cutout="cutouts/influencer.webm" text="15 DAYS" size={330} color={COLORS.yellow} y={-470} /> },
  { name: "FACE TRACKING", how: "horizontal → vertical, camera follows you (face_track.py)", render: () => (
    <SplitScreen top={<V src="stock/entrepreneur.mp4" />} bottom={<V src="stock/entrepreneur_vertical.mp4" />} />) },
  { name: "COLOR GRADES", how: "warm_film · teal_orange · moody_night · clean_pop · bw · money_green", render: () => (
    <>
      <Sequence durationInFrames={32}><Grade look="warm_film"><V src="stock/vlogger.mp4" /></Grade></Sequence>
      <Sequence from={32} durationInFrames={32}><Grade look="teal_orange"><V src="stock/vlogger.mp4" start={30} /></Grade></Sequence>
      <Sequence from={64}><Grade look="moody_night"><V src="stock/vlogger.mp4" start={60} /></Grade></Sequence>
    </>) },
  { name: "SPEED RAMP", how: "normal → slow-mo → fast on the big moment", render: () => (
    <SpeedRamp src="clips/IMG_0823.mp4" parts={[{ frames: 26, rate: 1 }, { frames: 44, rate: 0.3 }, { frames: 26, rate: 2.2 }]} />) },
  { name: "LIVE COIN CHART", how: "any coin address → real candles + buy/sell (coin_chart.py)", render: () => <CoinChart chart="charts/dacitycoin.json" /> },
  { name: "AUTO PNL CARD", how: "from numbers, no filming needed", render: () => <PnLCard token="EXAMPLE" profit={50000} invested={10000} pct={500} date="sample" /> },
  { name: "BRAND KIT", how: "intro sting · name tag · end card", render: () => (
    <><Sequence durationInFrames={34}><IntroSting /></Sequence>
      <Sequence from={34}><V src="stock/influencer.mp4" start={60} /><LowerThird /></Sequence></>) },
  { name: "3D COIN + 3D TEXT", how: "real 3D (WebGL)", render: () => (
    <><AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #2a2210, #06080c 72%)" }} /><Coin3D label="ICY" /><Text3D text="TRENCHES" size={140} y={580} /></>) },
  { name: "ANIMATED STICKERS", how: "Google animated emoji (lottie_emoji.py)", render: () => (
    <><V src="clips/IMG_0825.mp4" /><LottieSticker src="lottie/rocket.json" x={280} y={600} size={300} />
      <Sequence from={10}><LottieSticker src="lottie/money_face.json" x={800} y={1150} size={300} /></Sequence>
      <Sequence from={20}><LottieSticker src="lottie/explode.json" x={300} y={1250} size={260} /></Sequence></>) },
  { name: "THUMBNAILS", how: "3 layouts to pick from (Thumbnail still)", render: () => (
    <AbsoluteFill style={{ background: "#0b0d12", justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 30, paddingTop: 260 }}>
      {["A", "B", "C"].map((l) => <Img key={l} src={staticFile(`thumbs/thumb_${l}.png`)} style={{ width: 900, borderRadius: 18, boxShadow: "0 20px 50px rgba(0,0,0,.6)" }} />)}
    </AbsoluteFill>) },
];
export const PRO_REEL_FRAMES = ITEMS.length * ITEM;
export const ProReel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    {ITEMS.map((it, i) => (
      <Sequence key={i} from={i * ITEM} durationInFrames={ITEM}>
        {it.render()}
        <Label n={i + 1} name={it.name} how={it.how} />
      </Sequence>
    ))}
    <ProgressBar total={PRO_REEL_FRAMES} />
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
