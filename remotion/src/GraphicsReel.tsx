// Reference reel #3: images/stickers + graphic effects, each labelled by name.
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from "remotion";
import { COLORS, Grain, fontFamily } from "./components/fx";
import { ProgressBar, Sfx } from "./components/effects";
import {
  ComicBurst, Confetti, DrawChart, IconRain, ImageCard, KenBurns, Magnifier, NeonText, NotificationPop, Shockwave,
  ShineText, Sparks, SpeedLines, Sticker, TickerTape, TweetCard,
} from "./components/graphics";

const ITEM = 78;
const Clip: React.FC<{ src: string; start?: number; dim?: number }> = ({ src, start = 10, dim = 0 }) => (
  <AbsoluteFill>
    <OffthreadVideo src={staticFile(src)} startFrom={start} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    {dim ? <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} /> : null}
  </AbsoluteFill>
);
const Dark: React.FC = () => <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1b2335, #05060a 72%)" }} />;

const Label: React.FC<{ n: number; name: string; sound?: string }> = ({ n, name, sound }) => (
  <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center", zIndex: 10 }}>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 30, color: COLORS.yellow, letterSpacing: 4 }}>GRAPHIC {String(n).padStart(2, "0")}</div>
    <div style={{ fontFamily, fontWeight: 900, fontSize: 84, color: "#fff", textShadow: "0 6px 30px rgba(0,0,0,.8)" }}>{name}</div>
    {sound ? <div style={{ fontFamily, fontWeight: 600, fontSize: 34, color: "#ddd", marginTop: 6, textShadow: "0 4px 20px #000" }}>🔊 {sound}</div> : null}
  </div>
);

type Item = { name: string; sound?: string; at?: number; render: () => React.ReactNode };
const IMG = "images/shiba-inu-dog";

const ITEMS: Item[] = [
  { name: "STICKER (CUTOUT)", sound: "pop_light", at: 6, render: () => <><Clip src="clips/screen_pulse.mp4" dim={0.2} /><Sticker src={`${IMG}/01_cut.png`} x={560} y={1000} width={560} /></> },
  { name: "IMAGE CARD", sound: "cam_shutter", at: 4, render: () => <><Clip src="clips/screen_chart.mp4" dim={0.4} /><ImageCard src={`${IMG}/03.jpg`} caption="the next GTA 6 meme?" /></> },
  { name: "PHOTO B-ROLL", render: () => <KenBurns src={`${IMG}/04.jpg`} durationInFrames={ITEM} /> },
  { name: "MONEY RAIN", sound: "money_coins_handling", at: 8, render: () => <><Clip src="clips/IMG_0825.mp4" /><IconRain /></> },
  { name: "CONFETTI", sound: "crowd_cheer", at: 2, render: () => <><Clip src="clips/IMG_0823.mp4" /><Confetti /></> },
  { name: "SPARKS + SHOCKWAVE", sound: "imp_future_bass", at: 6, render: () => (
    <><Clip src="clips/IMG_0825.mp4" start={30} />
      <Sequence from={6}><Shockwave x={560} y={760} /><Sparks x={560} y={760} /></Sequence></>
  ) },
  { name: "SPEED LINES", sound: "rise_cinematic", at: 20, render: () => <><Clip src="clips/IMG_0823.mp4" start={30} /><SpeedLines x={560} y={800} /></> },
  { name: "NOTIFICATION POP", sound: "notif_message", at: 4, render: () => (
    <><Clip src="clips/screen_pulse.mp4" dim={0.35} /><Sequence from={4}><NotificationPop title="New callout from Icy" body="Something's launching… 👀" y={300} /></Sequence></>
  ) },
  { name: "TWEET CARD", sound: "notif_cyber", at: 4, render: () => (
    <><Clip src="clips/screen_chart.mp4" dim={0.55} /><Sequence from={4}><TweetCard name="Icy" handle="@IcyFusion_" text="GTA 6 drops in 10 days. Most people still aren't set up." /></Sequence></>
  ) },
  { name: "TICKER TAPE", render: () => (
    <><Clip src="clips/screen_chart.mp4" />
      <TickerTape y={420} items={[{ sym: "VICE", chg: "48%", up: true }, { sym: "LUCIA", chg: "12%", up: false }, { sym: "JASON", chg: "220%", up: true }, { sym: "LEONIDA", chg: "9%", up: true }]} /></>
  ) },
  { name: "CHART DRAW", sound: "trans_ui_zoom_in", at: 2, render: () => <><Dark /><DrawChart points={[2, 3, 2.6, 4, 3.4, 6, 5.2, 8, 7, 12, 10.5, 16]} /></> },
  { name: "SHINE TEXT", sound: "fx_wand_sparkle", at: 8, render: () => <><Clip src="clips/IMG_0825.mp4" dim={0.6} /><ShineText text="+$850K" /></> },
  { name: "NEON TEXT", sound: "fx_radio_static", at: 0, render: () => <><Dark /><NeonText text="VICE CITY" /></> },
  { name: "COMIC BURST", sound: "imp_wood_hit", at: 4, render: () => <><Clip src="clips/IMG_0669.mp4" /><Sequence from={4}><ComicBurst text="OUCH!" color="#FF4D5E" /></Sequence></> },
  { name: "MAGNIFIER", sound: "trans_ui_zoom_in", at: 6, render: () => (
    <><Clip src="clips/IMG_0825.mp4" start={30} />
      <Sequence from={6}><Magnifier x={560} y={760} r={250} zoom={2}><Clip src="clips/IMG_0825.mp4" start={36} /></Magnifier></Sequence></>
  ) },
];

export const GRAPHICS_REEL_FRAMES = ITEMS.length * ITEM;

export const GraphicsReel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    {ITEMS.map((it, i) => (
      <Sequence key={i} from={i * ITEM} durationInFrames={ITEM}>
        {it.render()}
        <Label n={i + 1} name={it.name} sound={it.sound} />
        {it.sound && it.at !== undefined ? <Sfx name={it.sound as never} at={it.at} volume={0.55} maxSeconds={2.5} /> : null}
      </Sequence>
    ))}
    <ProgressBar total={GRAPHICS_REEL_FRAMES} />
    <Grain opacity={0.05} />
  </AbsoluteFill>
);
