// Music layering demo: trailer-style montage cut on the beat, then voice with the music auto-ducking
// underneath, then the music swells back for the outro. Song: Mixkit "Need for Speed" (free licence).
import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { COLORS, Flash, Grain, KineticText, Vignette, fontFamily } from "./components/fx";
import { BoxCaptions, ZoomIn } from "./components/effects";
import { MusicTrack, voiceToRanges } from "./components/music";
import BEATS from "../public/music/need-for-speed.beats.json";
import VOICE from "./demo_voice.json";

const FPS = 30;
const SONG_START = 13.6;                         // start just before the song's first drop (13.77s)
const beatsF = BEATS.beats.filter((b) => b >= SONG_START).map((b) => Math.round((b - SONG_START) * FPS));
const CUTS = [0, ...beatsF.filter((_, i) => i % 2 === 1).slice(0, 8)];   // a cut every 2 beats
const MONTAGE = CUTS[CUTS.length - 1];
const VOICE_FROM = MONTAGE;
const VOICE_LEN = Math.round(VOICE.duration * FPS);
const OUTRO = 90;
export const MUSIC_DEMO_FRAMES = VOICE_FROM + VOICE_LEN + OUTRO;

const MONTAGE_CLIPS = ["clips/IMG_0825.mp4", "clips/screen_pulse.mp4", "clips/IMG_0659.mp4", "clips/screen_chart.mp4",
  "clips/IMG_0823.mp4", "clips/IMG_0660.mp4", "clips/screen_pulse.mp4", "clips/IMG_0825.mp4"];

export const MusicDemo: React.FC = () => {
  const { fps } = useVideoConfig();
  const duck = voiceToRanges(VOICE.words, fps).map(([a, b]) => [a + VOICE_FROM, b + VOICE_FROM] as [number, number]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* montage: one clip per 2 beats, punch-in on every cut */}
      {CUTS.slice(0, -1).map((c, i) => (
        <Sequence key={i} from={c} durationInFrames={CUTS[i + 1] - c}>
          <ZoomIn frames={6}>
            <OffthreadVideo src={staticFile(MONTAGE_CLIPS[i % MONTAGE_CLIPS.length])} startFrom={20 + i * 7} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </ZoomIn>
          <Flash frames={4} strength={0.35} />
        </Sequence>
      ))}
      <Sequence durationInFrames={MONTAGE}><Vignette /><KineticText text="THE TRENCHES" size={150} /></Sequence>

      {/* voice section: music ducks under the voice automatically */}
      <Sequence from={VOICE_FROM} durationInFrames={VOICE_LEN}>
        <OffthreadVideo src={staticFile("clips/screen_chart.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <Vignette />
        <Audio src={staticFile("voice/demo_voice.wav")} />
        <BoxCaptions words={VOICE.words} y={1250} />
        <div style={{ position: "absolute", top: 160, width: "100%", textAlign: "center", fontFamily, fontWeight: 900, fontSize: 40, color: COLORS.yellow }}>
          🎵 music ducks under the voice
        </div>
      </Sequence>

      {/* outro: music swells back */}
      <Sequence from={VOICE_FROM + VOICE_LEN} durationInFrames={OUTRO}>
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1a2233, #06070a 70%)" }} />
        <KineticText text="@icyfusionpf" size={110} color={COLORS.yellow} />
      </Sequence>

      <MusicTrack src="music/need-for-speed.mp3" from={0} durationInFrames={MUSIC_DEMO_FRAMES} songStartSec={SONG_START}
        volume={0.75} duck={duck} duckTo={0.12} fadeIn={2} fadeOut={45} />
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};
