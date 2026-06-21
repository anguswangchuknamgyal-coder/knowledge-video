import { Config } from "@remotion/cli/config";

// 16:9 explainer defaults. Per-render options (concurrency, scale) are passed via CLI.
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
