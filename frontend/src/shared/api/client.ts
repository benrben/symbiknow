import { runtime, apiUrl } from "../runtime";
export { rebaseServerUrl as rebaseUrl } from "../runtime";
import { tNow as t, type T, type WordKey } from "../words";
import { useSyncExternalStore } from "react";
import type { Doc, Evidence, Link, Library } from "./contracts.generated.ts";
export type {
  DocumentReference, EvidenceReference, ProcessingDescriptor, RevisionToken,
  Evidence, SearchAnswer, AnswerCheck, Link, Doc, Library, Detail, CardPreview, SearchResponse, VersionsPage, LinkEvidence,
} from "./contracts.generated.ts";

export function folderCounts(leaves: Record<string, number>) {
  const counts: Record<string, number> = {};
  for (const [path, count] of Object.entries(leaves)) {
    const parts = path.split(" / ");
    for (let i = 1; i <= parts.length; i++) {
      const parent = parts.slice(0, i).join(" / ");
      counts[parent] = (counts[parent] || 0) + count;
    }
  }
  return counts;
}
export function linkKey(link: Link) {
  const endpoints = [
    [link.source_document_id, link.source_version],
    [link.document_id, link.version],
  ];
  if (["related", "duplicate"].includes(link.relation))
    endpoints.sort((a, b) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b)),
    );
  return JSON.stringify([link.relation, endpoints]);
}
export function uniqueLinks(links: Link[]) {
  return [...new Map(links.map((link) => [linkKey(link), link])).values()];
}
export function indexingLabel(status?: string, translate: T = t) {
  const key = ({
    indexed: "indexing.indexed",
    pending: "indexing.queued",
    queued: "indexing.queued",
    indexing: "indexing.inProgress",
    unregistered: "indexing.unregistered",
    empty: "indexing.empty",
    unsupported: "indexing.unsupported",
    failed: "indexing.failed",
    disabled: "indexing.disabled",
    needs_description: "indexing.needsDescription",
    needs_ocr: "indexing.needsOcr",
  } as Record<string, WordKey>)[status || ""] || "indexing.unknown";
  return translate(key);
}
// One bounded data owner for all component reads. Revisions include same-head
// extraction changes; response text stays in memory and never localStorage.
let readRevision = "";
let readEpoch = 0;
const revisionListeners = new Set<() => void>();
export function useDataRevision() {
  return useSyncExternalStore(
    (listener) => { revisionListeners.add(listener); return () => revisionListeners.delete(listener); },
    () => readRevision,
  );
}
const responses = new Map<string, { value: unknown; bytes: number; until: number }>();
type SharedRequest = { promise: Promise<unknown>; controller: AbortController; consumers: number; settled: boolean };
const inFlight = new Map<string, SharedRequest>();
let retainedBytes = 0;
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;
const librarySnapshots = new Map<string, { value: Library; bytes: number }>();
let librarySnapshotBytes = 0;
const MAX_LIBRARY_SNAPSHOT_BYTES = 4 * 1024 * 1024;
function librarySnapshotKey(action: string) {
  const [operation, query = ""] = action.split("?", 2);
  if (operation !== "library") return undefined;
  const parameters = new URLSearchParams(query);
  parameters.sort();
  return JSON.stringify([readRevision, parameters.toString()]);
}
/** A revision-bound display snapshot only. Call api() to refresh every visit. */
export function peekCachedLibrary(action: string): Library | undefined {
  const key = librarySnapshotKey(action);
  const snapshot = key && librarySnapshots.get(key);
  if (!snapshot) return undefined;
  librarySnapshots.delete(key!);
  librarySnapshots.set(key!, snapshot);
  return structuredClone(snapshot.value);
}
function retainLibrary(action: string, value: Library) {
  if (!value.library_id || value.index_revision === undefined
      || value.organization_revision === undefined || value.manual_revision === undefined) return;
  const key = librarySnapshotKey(action);
  if (!key) return;
  const bytes = new TextEncoder().encode(JSON.stringify(value)).byteLength;
  if (bytes > MAX_LIBRARY_SNAPSHOT_BYTES / 4) return;
  const previous = librarySnapshots.get(key);
  if (previous) librarySnapshotBytes -= previous.bytes;
  librarySnapshots.delete(key);
  librarySnapshots.set(key, { value: structuredClone(value), bytes });
  librarySnapshotBytes += bytes;
  while (librarySnapshots.size > 16 || librarySnapshotBytes > MAX_LIBRARY_SNAPSHOT_BYTES) {
    const oldest = librarySnapshots.keys().next().value!;
    librarySnapshotBytes -= librarySnapshots.get(oldest)!.bytes;
    librarySnapshots.delete(oldest);
  }
}
export function invalidateResponses(revision: string = crypto.randomUUID()) {
  if (revision === readRevision) return;
  readRevision = revision;
  readEpoch += 1;
  responses.clear();
  retainedBytes = 0;
  librarySnapshots.clear();
  librarySnapshotBytes = 0;
  revisionListeners.forEach((listener) => listener());
}
function observeRevision(value: unknown, epoch: number) {
  const result = value as Partial<Library>;
  if (result?.library_id && result.index_revision !== undefined) {
    const revision = JSON.stringify([
      result.library_id, result.index_revision,
      result.organization_revision, result.manual_revision,
    ]);
    if (epoch !== readEpoch && revision !== readRevision)
      throw new DOMException("Library revision changed", "AbortError");
    invalidateResponses(revision);
  }
}
function abortable<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}
function consume<T>(request: SharedRequest, signal?: AbortSignal): Promise<T> {
  request.consumers++;
  return abortable(request.promise as Promise<T>, signal).then(value => structuredClone(value)).finally(() => {
    request.consumers--;
    if (!request.consumers && !request.settled) request.controller.abort();
  });
}
function canonicalRequest(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalRequest);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, canonicalRequest(item)]));
  return value;
}
export async function api<T>(
  action: string,
  args?: object,
  signal?: AbortSignal,
): Promise<T> {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const operation = action.split("?")[0];
  const post = args !== undefined;
  const read = !post || operation === "search";
  // Every other POST changes the library: what was read before is stale once it lands.
  const mayPublish = post && operation !== "search";
  if (mayPublish) invalidateResponses();
  const key = JSON.stringify([readRevision, action, canonicalRequest(args)]);
  const cacheable = !post && /^(card|document)\?/.test(action);
  const retained = cacheable && responses.get(key);
  if (retained && retained.until > Date.now()) return abortable(Promise.resolve(structuredClone(retained.value) as T), signal);
  const existing = read && inFlight.get(key);
  if (existing && !existing.controller.signal.aborted) return consume<T>(existing, signal);
  if (read && inFlight.size >= 128) throw new Error(t("client.tooManyReads"));
  const revision = readRevision;
  const epoch = readEpoch;
  const controller = new AbortController();
  const shared: SharedRequest = { controller, consumers: 0, settled: false, promise: Promise.resolve() };
  const work = (async () => {
    const response = await fetch(apiUrl(action), {
      signal: read ? controller.signal : signal,
      ...(args ? {
        method: "POST",
        headers: { "Content-Type": "application/json", ...runtime.writeHeaders },
        body: JSON.stringify(args),
      } : {}),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.status === 413 ? t("client.tooLarge") : t("client.requestFailed") }));
      throw new Error(error.error || t("client.requestFailed"));
    }
    const value = await response.json();
    if (read && controller.signal.aborted)
      throw new DOMException("Aborted", "AbortError");
    if (cacheable && revision !== readRevision)
      throw new DOMException("Library revision changed", "AbortError");
    if (read) observeRevision(value, epoch);
    // observeRevision may have advanced the epoch: retain under the response's
    // observed revision, never the request's older namespace.
    if (!post && operation === "library") retainLibrary(action, value);
    if (cacheable && revision === readRevision) {
      const bytes = new TextEncoder().encode(JSON.stringify(value)).byteLength;
      if (bytes <= MAX_RESPONSE_BYTES / 4) {
        const old = responses.get(key);
        if (old) retainedBytes -= old.bytes;
        responses.delete(key);
        responses.set(key, { value, bytes, until: Date.now() + 1000 });
        retainedBytes += bytes;
        while (responses.size > 128 || retainedBytes > MAX_RESPONSE_BYTES) {
          const oldest = responses.keys().next().value!;
          retainedBytes -= responses.get(oldest)!.bytes;
          responses.delete(oldest);
        }
      }
    }
    return value as T;
  })();
  if (read) {
    shared.promise = work;
    inFlight.set(key, shared);
    const finish = () => { shared.settled = true; if (inFlight.get(key) === shared) inFlight.delete(key); };
    work.then(finish, finish);
  }
  if (mayPublish) work.then(() => invalidateResponses(), () => invalidateResponses());
  return read ? consume<T>(shared, signal) : abortable(work, signal).then((value) => structuredClone(value));
}
export const title = (d: Doc) => d.filename.replace(/\.[^.]+$/, "");
export const formatLabel = (d: Doc) =>
  d.filename.split(".").length > 1
    ? d.filename.split(".").at(-1)!.toUpperCase().slice(0, 12)
    : kind(d);
export function kind(d: Doc) {
  if (d.mime_type === "application/pdf") return "PDF";
  if (d.mime_type.startsWith("image/")) return "Image";
  if (/\.md$|markdown/.test(d.filename + " " + d.mime_type)) return "Markdown";
  if (/html/.test(d.mime_type)) return "HTML";
  if (/\.csv$/i.test(d.filename) || d.mime_type === "text/csv") return "CSV";
  if (/\.(docx?|odt|rtf)$/i.test(d.filename)) return "Word";
  return d.mime_type.startsWith("text/") ? "Text" : "File";
}
export const fileUrl = (d: Doc, download = false) =>
  apiUrl(`${download ? "download" : "original"}?id=${encodeURIComponent(d.document_id)}&version=${encodeURIComponent(d.version)}`);
/** A passage the search found: the extra fields only the brain's search sends. */
export type SearchEvidence = Evidence & { match_text?: string; line_number?: number };
/** What the brain's `search` action answers. */
export type SearchReply = {
  query: string;
  mode: string;
  status?: string;
  total_matches: number;
  truncated: boolean;
  elapsed_ms: number;
  matches: Doc[];
};
export function location(e: SearchEvidence) {
  const page = e.provenance.page ?? e.provenance.pages?.[0]?.page_no;
  if (page) return t("client.pageNumber", { page });
  const headings = e.provenance.headings?.join(" › ");
  if (headings) return headings;
  return e.line_number ? t("client.lineNumber", { line: e.line_number }) : t("client.passage");
}
export function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const left = Object.entries(a),
    right = Object.entries(b);
  return (
    left.length === right.length &&
    left.every(
      ([key, value]) =>
        Object.prototype.hasOwnProperty.call(b, key) &&
        sameValue(value, (b as Record<string, unknown>)[key]),
    )
  );
}

/** What `upload` answers: the saved file. The brain reads it before it answers, so `status` is final. */
export type UploadReceipt = Doc;

const IMAGE_SUFFIX = /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i;
/** Raster images are stored as uploaded and are searchable only through their description (text-only search). */
export function isImage(filename: string, mime?: string) {
  if (mime === "image/svg+xml" || /\.svg$/i.test(filename)) return false;
  return (mime || "").startsWith("image/") || IMAGE_SUFFIX.test(filename);
}
export const MAX_DESCRIPTION = 2000;
/** Saves a new version of an image with the same bytes and this description. */
export function describeImage(doc: Pick<Doc, "document_id" | "version">, description: string) {
  return api<UploadReceipt>("describe", {
    document_id: doc.document_id,
    expected_version: doc.version,
    description,
  });
}

function base64Of(bytes: Uint8Array) {
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(raw);
}
/** Saves a file as one request: a new file, or (with `id` and `expected`) a new version of an existing one. */
export async function uploadFile(
  file: File,
  onProgress: (n: number) => void,
  options: { id?: string; expected?: string; description?: string; folder?: string } = {},
  limits = { max_file_bytes: 268435456 },
) {
  if (file.size > limits.max_file_bytes)
    throw new Error(t("client.fileTooLarge", { mib: limits.max_file_bytes / 1048576 }));
  onProgress(0);
  const content_base64 = base64Of(new Uint8Array(await file.arrayBuffer()));
  const receipt = await api<UploadReceipt>("upload", {
    filename: file.name,
    mime_type: file.type || undefined,
    document_id: options.id,
    expected_version: options.expected,
    description: options.description || undefined,
    folder: options.folder,
    content_base64,
  });
  onProgress(100);
  return receipt;
}

/** The documents under a folder (the folder itself and every folder below it), each with its full record. */
export async function documentsUnder(folder: string, signal?: AbortSignal) {
  const found: Doc[] = [];
  let cursor: string | undefined;
  do {
    const query = new URLSearchParams({ folder });
    if (cursor) query.set("cursor", cursor);
    const page = await api<Library>("library?" + query, undefined, signal);
    found.push(...page.documents);
    cursor = page.has_more ? page.next_cursor || undefined : undefined;
  } while (cursor);
  return found.filter((d) => d.folder === folder || (d.folder ?? "").startsWith(folder + " / "));
}
/** Puts files in folders, one after another ("" is unfiled); stops at the first that fails and says how far it got. */
export async function moveDocuments<T extends Pick<Doc, "document_id">>(docs: T[], folderFor: (doc: T) => string) {
  let moved = 0;
  try {
    for (const doc of docs) {
      await api<Doc>("organization-correction", { document_id: doc.document_id, folder: folderFor(doc) });
      moved++;
    }
  } catch (e) {
    throw new Error(t("client.movedPartly", { moved, total: docs.length, message: (e as Error).message }));
  }
  return moved;
}
/** Removes a folder without losing a file: everything in it and below it goes to Unfiled (the brain's own delete-folder deletes the files). */
export async function unfileFolder(folder: string) {
  const docs = await documentsUnder(folder);
  await moveDocuments(docs, () => "");
  return docs.length;
}
/**
 * Renames or moves a folder. The brain has no folder record, only a folder on each file, so every file under the folder
 * gets the new path with the part below the folder kept ("A / B / c" moved from "A / B" to "A / X" becomes "A / X / c").
 */
export async function relocateFolder(from: string, to: string) {
  if (!to || to === from || to.startsWith(from + " / ")) throw new Error(t("client.folderIntoItself"));
  const docs = await documentsUnder(from);
  await moveDocuments(docs, (d) => to + (d.folder ?? from).slice(from.length));
  return { from, to, moved: docs.length };
}

/** Tokens stay in memory and WebSocket subprotocol headers, never in URLs. */
export function assistantSocket(session: { session_id: string; token: string }): WebSocket {
  const url = new URL(apiUrl(`agent-chat/${encodeURIComponent(session.session_id)}`), window.location.href);
  url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return new WebSocket(url, ["symbiknow-assistant", `token.${session.token}`]);
}

/** Reads a text original in one request; a file past 2 MiB is not previewed. */
export async function readOriginalText(doc: Doc, signal?: AbortSignal) {
  const limit = 2 * 1024 * 1024;
  const response = await fetch(fileUrl(doc), { signal });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || t("client.previewUnavailable"));
  }
  if (Number(response.headers.get("Content-Length")) > limit) {
    await response.body?.cancel();
    throw new Error(t("client.textTooLarge"));
  }
  // Enforce the preview bound even when the server streams without a length.
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  const parts: string[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return parts.join("") + decoder.decode();
      bytes += chunk.value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new Error(t("client.textTooLarge"));
      }
      parts.push(decoder.decode(chunk.value, { stream: true }));
    }
  } finally { reader.releaseLock(); }
}
export function downloadOriginal(doc: Doc) {
  window.location.assign(fileUrl(doc, true));
}

/** Who wrote a version, a note or a search match, when the server says. Every part may be missing. */
export type WrittenBy = {
  key?: string | null;
  actor?: string | null;
  factory?: string | null;
  job?: string | null;
  agent?: string | null;
  person?: string | boolean | null;
};
/** The written_by of any server record, or undefined when it has none (older servers, local use). */
export function writtenByOf(record: unknown): WrittenBy | undefined {
  const value = (record as { written_by?: unknown } | null | undefined)?.written_by;
  if (!value || typeof value !== "object") return undefined;
  const w = value as WrittenBy;
  return w.key || w.actor || w.factory || w.job || w.agent || w.person ? w : undefined;
}
