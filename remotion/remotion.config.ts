import { Config } from "@remotion/cli/config";

// TikTok/Reels-ready output: H.264, high quality, yuv420p.
Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setCrf(18);
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);
// WebGL (3D coins / @remotion/three) in headless Chrome
Config.setChromiumOpenGlRenderer("angle");
