import HashWorker from "../shared/api/hash.worker.ts?worker&inline";

/**
 * The embeddable build's own runtime (it replaces shared/runtime.ts at build time).
 * Requests go to `${apiBase}/<action>` and carry no key: the host's server adds it.
 */
export const runtime = {
  apiBase: "/brain-api",
  writeHeaders: {} as Record<string, string>,
  storagePrefix: "brain.v1",
  // The worker travels inside the bundle, so it needs no file path from the host's bundler.
  createHashWorker: (): Worker => new HashWorker(),
};

export const apiUrl = (path: string) => `${runtime.apiBase}/${path}`;

/** The server hands back links that start with /api/; keep them on the host's base. */
export function rebaseServerUrl(url: string) {
  return /^\/api\//.test(url) ? apiUrl(url.slice("/api/".length)) : url;
}

export function setApiBase(base: string) {
  runtime.apiBase = base.replace(/\/+$/, "");
}
