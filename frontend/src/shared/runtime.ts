/**
 * Where this UI runs. Ben's own app uses these defaults as they are. The embeddable brain package replaces this
 * whole module at build time (see vite.brain.config.ts) with brain/runtime.ts, which has the same shape.
 */
export const runtime = {
  /** Every request goes to `${apiBase}/<action>`. */
  apiBase: "/api",
  /** Extra headers on writes (the local app's same-origin guard). */
  writeHeaders: { "X-Symbiknow-UI": "1" } as Record<string, string>,
  /** Prefix of every localStorage key the UI keeps. */
  storagePrefix: "symbiknow.v2",
  /** The worker that hashes a file before upload. */
  createHashWorker: (): Worker =>
    new Worker(new URL("./api/hash.worker.ts", import.meta.url), { type: "module" }),
};

/** `${apiBase}/<path>` */
export const apiUrl = (path: string) => `${runtime.apiBase}/${path}`;

/** The server hands back site-absolute links such as /api/export?token=..; keep them on this base. */
export function rebaseServerUrl(url: string) {
  return /^\/api\//.test(url) ? apiUrl(url.slice("/api/".length)) : url;
}
