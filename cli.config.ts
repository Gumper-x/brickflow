import type { BrickCliConfig } from "./packages/cli/config.d.ts";

export default {
  iconDuplicate: {
    apps: ["./apps/playground"],
  },
  iconUnused: {
    apps: ["./apps/playground"],
  },
  latest: {
    ignore: ['typescript'],
  },
  svgFix: {
    paths: ["./apps/playground/icons"],
  },
  translate: {
    apiKey: "",
    apps: ["apps/*"],
    locales: ["en", "ru", "de"],
    model: "gemini-3.5-flash-lite",
    provider: "google",
    productContext: "Creators sell goods packs.",
  },
} satisfies BrickCliConfig;
