import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { brainScope, swapModules } from "../scripts/brain/shared";

// A host page for the brain-ui screens. /brain-api is proxied to a brain server, adding what a host's server adds:
// the admin bearer token and who is acting. Writes also carry the same-origin headers the local guard asks for, so
// this works against a plain local server (before keys) and against a brain-mode server (with them).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.BRAIN_URL || process.env.BRAIN_URL || "http://127.0.0.1:8790";
  const file = env.BRAIN_ADMIN_TOKEN_FILE || process.env.BRAIN_ADMIN_TOKEN_FILE;
  const token = (env.BRAIN_ADMIN_TOKEN || process.env.BRAIN_ADMIN_TOKEN || (file ? readFileSync(file, "utf8") : "")).trim();
  return {
    root: fileURLToPath(new URL(".", import.meta.url)),
    plugins: [swapModules(), react()],
    css: { postcss: { plugins: [brainScope()] } },
    server: {
      host: "127.0.0.1",
      port: Number(env.DEMO_PORT || process.env.DEMO_PORT || 5180),
      strictPort: true,
      fs: { allow: [".."] },
      proxy: {
        "/brain-api": {
          target,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/brain-api/, "/api"),
          configure: (proxy) => {
            proxy.on("proxyReq", (req) => {
              if (token) req.setHeader("Authorization", `Bearer ${token}`);
              req.setHeader("X-Brain-Actor", "person");
              req.setHeader("Origin", target);
              if (req.method !== "GET" && req.method !== "HEAD") req.setHeader("X-Symbiknow-UI", "1");
            });
          },
        },
      },
    },
  };
});
