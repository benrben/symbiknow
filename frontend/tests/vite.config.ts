import { defineConfig, mergeConfig } from "vite";
import appConfig from "../vite.config.ts";

export default mergeConfig(
  appConfig,
  defineConfig({
    // Pre-bundle the upload hash worker's dependency. Found late on a cold cache, it made Vite reload the page
    // in the middle of tests/e2e/hash-memory.spec.ts ("Execution context was destroyed").
    optimizeDeps: { include: ["@noble/hashes/sha2.js"] },
    server: {
      proxy: {
        "/api": {
          target: `http://127.0.0.1:${process.env.SYMBIKNOW_UI_PORT || "8766"}`,
        },
      },
    },
  }),
);
