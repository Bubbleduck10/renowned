// Leonida Live promos. A separate entry point from the Icy edits, so nothing
// in ../Root.tsx changes:
//
//   node node_modules/@remotion/cli/remotion-cli.js render src/leonida/index.tsx EmptyOnPurpose out/leonida-empty-on-purpose.mp4
//   node node_modules/@remotion/cli/remotion-cli.js studio src/leonida/index.tsx --port 3124
//
// Footage lives in public/leonida and is recorded from the real map by
// C:\Users\angel\gta6-map\scripts\capture-footage.mjs. It shows placeholder
// pins ("???") only: no video may show a find that is not real.
//
// Wording rule (same as the X posts): nothing here claims the map is "first"
// or "instant". Captions say what the map does.

import React from "react";
import { Composition, registerRoot } from "remotion";
import { Promo, PromoScript, promoFrames } from "./Promo";

const V = { fps: 30, width: 1080, height: 1920 } as const;

// 1. The teaser: the map is empty because the game is not out.
const emptyOnPurpose: PromoScript = {
  hook: ["this GTA 6", "map is", "empty"],
  thin: "on purpose.",
  hookFrames: 72,
  clips: [
    { src: "fill.mp4", startAt: 1.2, frames: 186, zoom: 1.32, shiftY: -10,
      captions: [{ at: 0, text: "the game isn't out yet" }, { at: 58, text: "on november 19 it fills up" }, { at: 122, text: "with what players actually find" }],
      pops: [{ at: 60, frames: 54, text: "nov 19" }] },
    { src: "open.mp4", startAt: 0.9, frames: 84, zoom: 1.02, shiftY: 20,
      captions: [{ at: 0, text: "every easter egg, hidden goal and secret" }, { at: 44, text: "pinned where it is" }] },
  ],
  endFrames: 78,
};

// 2. The call for reports: anyone can put a find on the map.
const reportIt: PromoScript = {
  hook: ["find something", "first in", "GTA 6?"],
  thin: "put it on the map.",
  hookFrames: 70,
  clips: [
    { src: "report.mp4", startAt: 0.9, frames: 232, rate: 1.1,
      captions: [{ at: 0, text: "tap report" }, { at: 30, text: "say what you found" }, { at: 96, text: "mark the exact spot" }, { at: 170, text: "once it's checked, it's on the map for everyone" }],
      pops: [{ at: 100, frames: 50, text: "exact spot" }] },
  ],
  endFrames: 78,
};

// 3. The use: finding one thing without digging through comments.
const exactSpot: PromoScript = {
  hook: ["where is that", "GTA 6", "easter egg?"],
  thin: "stop digging through comments.",
  hookFrames: 72,
  clips: [
    { src: "crowd.mp4", startAt: 1.0, frames: 190, rate: 1.2, zoom: 1.02, shiftY: 10,
      captions: [{ at: 0, text: "every find goes on one map" }, { at: 66, text: "zoom in on the crowd" }, { at: 130, text: "tap one. that's the exact spot." }] },
    { src: "open.mp4", startAt: 3.3, frames: 72, zoom: 1.02, shiftY: 20,
      captions: [{ at: 0, text: "copy its link. it opens right there." }] },
  ],
  endFrames: 78,
};

const Root: React.FC = () => (
  <>
    <Composition id="EmptyOnPurpose" component={Promo} defaultProps={emptyOnPurpose} durationInFrames={promoFrames(emptyOnPurpose)} {...V} />
    <Composition id="ReportIt" component={Promo} defaultProps={reportIt} durationInFrames={promoFrames(reportIt)} {...V} />
    <Composition id="ExactSpot" component={Promo} defaultProps={exactSpot} durationInFrames={promoFrames(exactSpot)} {...V} />
  </>
);

registerRoot(Root);
