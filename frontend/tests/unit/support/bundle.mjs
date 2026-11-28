import { build } from "esbuild";
/** Loads a TypeScript module together with the modules it imports, so a test can use the real file. */
export async function loadModule(url) {
  const result = await build({
    entryPoints: [new URL(url, import.meta.url).pathname],
    bundle: true, format: "esm", platform: "node", write: false, logLevel: "silent", jsx: "automatic", loader: { ".css": "empty" },
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(" + JSON.stringify(import.meta.url) + ");" },
  });
  return import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64"));
}
