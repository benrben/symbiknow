import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { brainScope, frontendRoot, src, swapModules } from "./scripts/brain/shared";

export default defineConfig({
  root: frontendRoot,
  publicDir: false,
  plugins: [swapModules(), react()],
  css: { postcss: { plugins: [brainScope()] } },
  worker: { format: "iife" },
  build: {
    outDir: "brain-dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    sourcemap: false,
    minify: true,
    lib: { entry: src("brain/index.ts"), formats: ["es"], fileName: () => "index.js", cssFileName: "style" },
    rollupOptions: {
      external: ["react", "react-dom", "react/jsx-runtime", "react-dom/client"],
      output: { inlineDynamicImports: true },
    },
  },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
