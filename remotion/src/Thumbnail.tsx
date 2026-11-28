// YouTube thumbnails (1280x720 stills). Render 3 layouts and pick the strongest:
//   node node_modules/@remotion/cli/remotion-cli.js still src/index.ts Thumbnail out.png --props='{"layout":"A",...}'
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { COLORS, fontFamily } from "./components/fx";

export type ThumbProps = {
  layout: "A" | "B" | "C";
  face: string;            // cut-out PNG of you (tools/find_image.py --cutout, or rembg on a frame)
  bg?: string;             // background image/screenshot (optional)
  big: string;             // the number / hook word, e.g. "+$850K"
  line?: string;           // short second line, e.g. "IN 30 DAYS"
  accent?: string;
};

const outline = (c = "#000", w = 10) =>
  [[w, 0], [-w, 0], [0, w], [0, -w], [w * 0.7, w * 0.7], [-w * 0.7, w * 0.7], [w * 0.7, -w * 0.7], [-w * 0.7, -w * 0.7]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${c})`).join(" ");

export const Thumbnail: React.FC<ThumbProps> = ({ layout, face, bg, big, line, accent = COLORS.green }) => {
  const bgEl = bg ? <Img src={staticFile(bg)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "brightness(.55) saturate(1.2) blur(2px)" }} />
    : <AbsoluteFill style={{ background: `radial-gradient(circle at 30% 50%, ${accent}55, #05070b 70%)` }} />;
  const faceEl = (style: React.CSSProperties) => <Img src={staticFile(face)} style={{ position: "absolute", filter: `${outline("#fff", 8)} drop-shadow(0 20px 40px rgba(0,0,0,.6))`, ...style }} />;
  const bigText = (size: number, style: React.CSSProperties) => (
    <div style={{ position: "absolute", fontFamily, fontWeight: 900, fontSize: size, lineHeight: 0.92, letterSpacing: -size * 0.04, color: accent,
      WebkitTextStroke: `${Math.round(size / 22)}px #000`, paintOrder: "stroke fill", textShadow: `0 0 50px ${accent}99, 0 12px 0 #000`, ...style }}>{big}</div>
  );
  const lineText = (size: number, style: React.CSSProperties) => line ? (
    <div style={{ position: "absolute", fontFamily, fontWeight: 900, fontSize: size, color: "#fff", WebkitTextStroke: `${Math.round(size / 14)}px #000`, paintOrder: "stroke fill",
      background: "transparent", ...style }}>{line}</div>
  ) : null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      {bgEl}
      {layout === "A" ? (<>   {/* face right, number left */}
        {bigText(200, { left: 50, top: 170, width: 760 })}
        {lineText(84, { left: 56, top: 470, maxWidth: 640 })}
        {faceEl({ right: -90, bottom: -10, height: 660 })}
      </>) : layout === "B" ? (<>   {/* face centre, number top, line bottom */}
        {faceEl({ left: "50%", bottom: -20, height: 600, transform: "translateX(-50%)" })}
        {bigText(170, { width: "100%", textAlign: "center", top: 20 })}
        {lineText(80, { width: "100%", textAlign: "center", bottom: 30 })}
      </>) : (<>   {/* before/after split */}
        <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(255,77,94,.35) 0 50%, rgba(61,255,143,.30) 50% 100%)" }} />
        <div style={{ position: "absolute", left: 636, top: 0, width: 8, height: 720, background: "#fff" }} />
        {faceEl({ left: 330, bottom: -20, height: 620 })}
        {bigText(150, { right: 40, top: 60, textAlign: "right" })}
        {lineText(80, { left: 40, top: 70, color: COLORS.red })}
      </>)}
    </AbsoluteFill>
  );
};
