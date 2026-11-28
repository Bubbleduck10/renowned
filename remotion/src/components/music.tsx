// Music layering for long-form edits: place songs on parts of the timeline, fade them, and
// automatically duck them under the voice so speech stays clear.
import React from "react";
import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";

export type Range = [number, number]; // [startFrame, endFrame) on the MAIN timeline

/**
 * One song on the timeline.
 *  from / durationInFrames — where it plays in the video
 *  songStartSec            — where in the song to start (skip the intro, start on the drop, …)
 *  volume                  — level when nobody is talking (0.0–1.0)
 *  duck                    — voice ranges (main-timeline frames); music dips to duckTo inside them
 *  fadeIn / fadeOut        — frames
 */
export const MusicTrack: React.FC<{
  src: string;
  from: number;
  durationInFrames: number;
  songStartSec?: number;
  volume?: number;
  duck?: Range[];
  duckTo?: number;
  duckRamp?: number;
  fadeIn?: number;
  fadeOut?: number;
}> = ({ src, from, durationInFrames, songStartSec = 0, volume = 0.5, duck = [], duckTo = 0.12, duckRamp = 8, fadeIn = 15, fadeOut = 30 }) => {
  const { fps } = useVideoConfig();
  const level = (f: number) => {
    const g = from + f; // main-timeline frame
    // fade in/out at the edges of this music block
    const edge = Math.min(
      interpolate(f, [0, Math.max(1, fadeIn)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      interpolate(f, [durationInFrames - Math.max(1, fadeOut), durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    );
    // ducking: distance into/out of the nearest voice range gives a smooth dip
    let d = 1;
    for (const [a, b] of duck) {
      const inside = g >= a && g < b ? 1 : g < a ? interpolate(g, [a - duckRamp, a], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
        : interpolate(g, [b, b + duckRamp * 2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      d = Math.min(d, 1 - inside * (1 - duckTo / Math.max(volume, 1e-3)));
    }
    return volume * edge * d;
  };
  return (
    <Sequence from={from} durationInFrames={durationInFrames}>
      <Audio src={staticFile(src)} startFrom={Math.round(songStartSec * fps)} volume={level} />
    </Sequence>
  );
};

/** Turn voice word timings (seconds) into duck ranges (frames), merging small gaps. */
export const voiceToRanges = (words: { s: number; e: number }[], fps: number, gapSec = 0.6): Range[] => {
  const out: Range[] = [];
  for (const w of words) {
    const a = Math.round(w.s * fps), b = Math.round(w.e * fps);
    const last = out[out.length - 1];
    if (last && a - last[1] <= gapSec * fps) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
};

/** Beat grid from tools/beats.py JSON, as frames — use to cut / pulse on the beat. */
export const beatsToFrames = (beatsSec: number[], fps: number, offsetSec = 0) => beatsSec.map((b) => Math.round((b - offsetSec) * fps));
