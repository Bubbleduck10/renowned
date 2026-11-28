import React from "react";
import { Composition, Still } from "remotion";
import { FlexDemo, FLEX_DEMO_FRAMES } from "./FlexDemo";
import { EffectsReel, EFFECTS_REEL_FRAMES, SoundReel, SOUND_REEL_FRAMES } from "./ToolkitReel";
import { GraphicsReel, GRAPHICS_REEL_FRAMES } from "./GraphicsReel";
import { MusicDemo, MUSIC_DEMO_FRAMES } from "./MusicDemo";
import { Draft, DRAFT_DEFAULT, draftMetadata } from "./Draft";
import { FaceScreen, FACE_SCREEN_DEFAULT, faceScreenMetadata } from "./FaceScreen";
import { HypeTrade, HYPE_TRADE_DEFAULT, hypeTradeMetadata } from "./HypeTrade";
import { LifeCine, LIFE_CINE_DEFAULT, lifeCineMetadata } from "./LifeCine";
import { CoinChart, PnLCard } from "./CoinChart";
import { BrandDemo, BRAND_DEMO_FRAMES } from "./BrandDemo";
import { Thumbnail } from "./Thumbnail";
import { ProReel, PRO_REEL_FRAMES } from "./ProReel";

// Every edit is a <Composition>. All vertical 1080x1920 @ 30fps (TikTok / Reels / Shorts).
const V = { fps: 30, width: 1080, height: 1920 } as const;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="FlexDemo" component={FlexDemo} durationInFrames={FLEX_DEMO_FRAMES} {...V} />
    <Composition id="EffectsReel" component={EffectsReel} durationInFrames={EFFECTS_REEL_FRAMES} {...V} />
    <Composition id="SoundReel" component={SoundReel} durationInFrames={SOUND_REEL_FRAMES} {...V} />
    <Composition id="GraphicsReel" component={GraphicsReel} durationInFrames={GRAPHICS_REEL_FRAMES} {...V} />
    <Composition id="MusicDemo" component={MusicDemo} durationInFrames={MUSIC_DEMO_FRAMES} {...V} />
    <Composition id="CoinChart" component={CoinChart} defaultProps={{ chart: "charts/dacitycoin.json" }} durationInFrames={210} {...V} />
    <Composition id="PnLCard" component={PnLCard} defaultProps={{ token: "EXAMPLE", profit: 50000, invested: 10000, pct: 500, date: "sample" }} durationInFrames={120} {...V} />
    <Composition id="BrandDemo" component={BrandDemo} durationInFrames={BRAND_DEMO_FRAMES} {...V} />
    <Composition id="ProReel" component={ProReel} durationInFrames={PRO_REEL_FRAMES} {...V} />
    <Still id="Thumbnail" component={Thumbnail} width={1280} height={720} defaultProps={{ layout: "A", face: "thumbs/face_cut.png", big: "+$850K", line: "IN ONE TRADE" }} />
    {/* auto first drafts from tools/make_draft.py (props.json) */}
    <Composition id="LifeCine" component={LifeCine} defaultProps={LIFE_CINE_DEFAULT} calculateMetadata={lifeCineMetadata} durationInFrames={60} fps={30} width={1080} height={1920} />
    <Composition id="HypeTrade" component={HypeTrade} defaultProps={HYPE_TRADE_DEFAULT} calculateMetadata={hypeTradeMetadata} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="FaceScreen" component={FaceScreen} defaultProps={FACE_SCREEN_DEFAULT} calculateMetadata={faceScreenMetadata} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="Draft9x16" component={Draft} defaultProps={DRAFT_DEFAULT} calculateMetadata={draftMetadata} durationInFrames={90} fps={30} width={1080} height={1920} />
    <Composition id="Draft16x9" component={Draft} defaultProps={DRAFT_DEFAULT} calculateMetadata={draftMetadata} durationInFrames={90} fps={30} width={1920} height={1080} />
    <Composition id="Draft1x1" component={Draft} defaultProps={DRAFT_DEFAULT} calculateMetadata={draftMetadata} durationInFrames={90} fps={30} width={1080} height={1080} />
  </>
);
