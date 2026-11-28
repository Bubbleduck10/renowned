// Brand kit + 3D + animated stickers demo.
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from "remotion";
import { Coin3D, EndCard, IntroSting, LottieSticker, LowerThird, Text3D } from "./components/brand";
import { Grain } from "./components/fx";

export const BRAND_DEMO_FRAMES = 30 + 90 + 90 + 90 + 75;
export const BrandDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Sequence durationInFrames={30}><IntroSting /></Sequence>
    <Sequence from={30} durationInFrames={90}>
      <OffthreadVideo src={staticFile("stock/influencer.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <Sequence from={8}><LowerThird /></Sequence>
      <Sequence from={30}><LottieSticker src="lottie/fire.json" x={850} y={520} size={260} /></Sequence>
    </Sequence>
    <Sequence from={120} durationInFrames={90}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #2a2210, #06080c 72%)" }} />
      <Coin3D label="$" />
      <Text3D text="TO THE MOON" size={120} y={560} />
    </Sequence>
    <Sequence from={210} durationInFrames={90}>
      <OffthreadVideo src={staticFile("clips/IMG_0825.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <LottieSticker src="lottie/money_with_wings.json" x={260} y={560} size={300} />
      <Sequence from={12}><LottieSticker src="lottie/mind_blown.json" x={820} y={1180} size={300} /></Sequence>
      <Sequence from={24}><LottieSticker src="lottie/hundred.json" x={300} y={1250} size={240} /></Sequence>
    </Sequence>
    <Sequence from={300} durationInFrames={75}><EndCard /></Sequence>
    <Grain opacity={0.05} />
  </AbsoluteFill>
);
