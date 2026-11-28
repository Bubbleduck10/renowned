// Demo flex edit: shows the new toolkit (kinetic text, zoom-through cuts, shakes,
// flashes, count-up, grain) on Icy's real PnL clips. 12s @ 30fps, 1080x1920.
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import {
  Banner, COLORS, CountUp, Flash, Grain, KineticText, PopIcon, PushClip, Vignette, fontFamily,
} from "./components/fx";

type Shot = { clip: string; frames: number; win: boolean; big?: boolean; label: string };

// red first, then the run of greens building to the biggest number
const SHOTS: Shot[] = [
  { clip: "clips/IMG_0669.mp4", frames: 30, win: false, label: "-$45.7K" },
  { clip: "clips/IMG_0672.mp4", frames: 28, win: false, label: "-$15.4K" },
  { clip: "clips/IMG_0660.mp4", frames: 26, win: true, label: "+$59K" },
  { clip: "clips/IMG_0659.mp4", frames: 26, win: true, label: "+$68.6K" },
  { clip: "clips/IMG_0823.mp4", frames: 40, win: true, big: true, label: "+$597K" },
  { clip: "clips/IMG_0825.mp4", frames: 50, win: true, big: true, label: "+$850K" },
];

const TITLE = 45;
const COUNT = 60;
const END = 45;
export const FLEX_DEMO_FRAMES = TITLE + SHOTS.reduce((s, x) => s + x.frames, 0) + COUNT + END;

export const FlexDemo: React.FC = () => {
  let t = TITLE;
  const placed = SHOTS.map((s) => {
    const from = t;
    t += s.frames;
    return { ...s, from };
  });
  const countFrom = t;
  const endFrom = t + COUNT;
  return (
    <AbsoluteFill style={{ backgroundColor: "#06070a" }}>
      {/* title */}
      <Sequence durationInFrames={TITLE}>
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1a2233 0%, #06070a 70%)" }} />
        <KineticText text="1 YEAR IN THE TRENCHES" size={128} />
      </Sequence>

      {/* PnL shots: zoom-through entry, shake + flash on the big ones */}
      {placed.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.frames}>
          <PushClip src={s.clip} durationInFrames={s.frames} startFrom={8} shake={!s.win || s.big} />
          <Vignette strength={0.5} />
          <Flash color={s.win ? (s.big ? "#ffffff" : COLORS.green) : COLORS.red} strength={s.big ? 0.85 : 0.4} />
          <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 560 }}>
            <div
              style={{
                fontFamily, fontWeight: 900, fontSize: s.big ? 150 : 110,
                color: s.win ? COLORS.green : COLORS.red,
                textShadow: `0 0 30px ${s.win ? COLORS.green : COLORS.red}99, 0 10px 40px rgba(0,0,0,.8)`,
              }}
            >
              {s.label}
            </div>
          </AbsoluteFill>
          {s.big ? <Audio src={staticFile("sfx/bass_hit.mp3")} volume={0.7} /> : null}
        </Sequence>
      ))}

      {/* best trade counts up over the blurred last clip */}
      <Sequence from={countFrom} durationInFrames={COUNT}>
        <AbsoluteFill style={{ filter: "blur(28px) brightness(0.45)" }}>
          <PushClip src="clips/IMG_0825.mp4" durationInFrames={COUNT} startFrom={60} enterFrames={1} />
        </AbsoluteFill>
        <CountUp to={850000} durationInFrames={40} size={190} label="best single trade" />
        <Sequence from={40}>
          <PopIcon src="icons/money_bag.png" x={540} y={560} size={220} durationInFrames={20} />
          <Audio src={staticFile("sfx/coin_prize.mp3")} volume={0.5} />
        </Sequence>
      </Sequence>

      {/* end card */}
      <Sequence from={endFrom} durationInFrames={END}>
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1a2233 0%, #06070a 70%)" }} />
        <KineticText text="@icyfusionpf" size={110} color={COLORS.yellow} y={-120} />
        <Banner />
      </Sequence>

      <Grain opacity={0.08} />
    </AbsoluteFill>
  );
};
