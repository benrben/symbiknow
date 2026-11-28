import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  api,
  kind,
  readOriginalText,
  title as docTitle,
  type Doc,
  type Library,
} from "../../shared/api/client";

const Answer = lazy(() => import("./core/Answer"));

export type CanvasPage = {
  title: string;
  format: "markdown" | "html" | "text";
  content: string;
  // Set for a file opened from the library; agent pages have none.
  source?: {
    document_id: string;
    version: string;
    folder?: string;
    filename: string;
  };
};

// The page cannot reach the network or the app: no same-origin, no forms, no popups.
const policy =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:";

export function sandboxed(content: string) {
  const body = content.replace(/^\s*<!doctype[^>]*>/i, "");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{color-scheme:light}body{margin:24px;font:15px/1.6 system-ui,sans-serif}</style></head><body>${body}</body></html>`;
}

const extension = { markdown: "md", html: "html", text: "txt" } as const;
const readable: Record<string, CanvasPage["format"]> = {
  Markdown: "markdown",
  HTML: "html",
  Text: "text",
};

function download(page: CanvasPage) {
  const url = URL.createObjectURL(
    new Blob([page.content], {
      type:
        page.format === "html"
          ? "text/html"
          : page.format === "markdown"
            ? "text/markdown"
            : "text/plain",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download =
    page.source?.filename ||
    `${page.title.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 120) || "canvas"}.${extension[page.format]}`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Lists readable library files, newest first, so one can open as a canvas tab. */
function LibraryPicker({
  add,
  close,
}: {
  add: (page: CanvasPage) => void;
  close: () => void;
}) {
  const [docs, setDocs] = useState<Doc[]>();
  const [query, setQuery] = useState("");
  const [opening, setOpening] = useState("");
  const [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const dismiss = useRef(close);
  dismiss.current = close;
  useEffect(() => {
    const abort = new AbortController();
    (async () => {
      const found: Doc[] = [];
      let cursor = "";
      // The library pages at 100; five pages covers a large personal library.
      for (let page = 0; page < 5; page++) {
        const result = await api<Library>(
          `library?limit=100&recent=true${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
          undefined,
          abort.signal,
        );
        found.push(...result.documents);
        if (!result.has_more || !result.next_cursor) break;
        cursor = result.next_cursor;
      }
      if (!abort.signal.aborted)
        setDocs(found.filter((doc) => kind(doc) in readable));
    })().catch((reason) => {
      if (!abort.signal.aborted) setError(String(reason?.message || reason));
    });
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) dismiss.current();
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      abort.abort();
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  const words = query.trim().toLowerCase();
  const shown = (docs || []).filter((doc) =>
    `${doc.filename} ${doc.folder || ""}`.toLowerCase().includes(words),
  );
  async function open(doc: Doc) {
    setOpening(doc.document_id);
    setError("");
    try {
      const content = await readOriginalText(doc);
      add({
        title: docTitle(doc),
        format: readable[kind(doc)],
        content,
        source: {
          document_id: doc.document_id,
          version: doc.version,
          folder: doc.folder || undefined,
          filename: doc.filename,
        },
      });
      close();
    } catch (reason) {
      setError(String((reason as Error)?.message || reason));
    } finally {
      setOpening("");
    }
  }
  return (
    <div
      ref={root}
      className="assistant-canvas-picker"
      role="dialog"
      aria-label="Add a file to the canvas"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        close();
      }}
    >
      <label className="assistant-canvas-picker-search">
        <Search size={14} aria-hidden="true" />
        <input
          autoFocus
          type="search"
          aria-label="Find a file to add"
          placeholder="Find a file to add…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && shown[0]) {
              event.preventDefault();
              void open(shown[0]);
            }
          }}
        />
      </label>
      {error && (
        <p className="assistant-canvas-picker-note" role="alert">
          {error}
        </p>
      )}
      {!docs && !error ? (
        <p className="assistant-canvas-picker-note" role="status">
          <LoaderCircle size={14} className="assistant-spin" /> Loading your
          files…
        </p>
      ) : (
        <ul>
          {shown.slice(0, 50).map((doc) => (
            <li key={doc.document_id}>
              <button
                type="button"
                disabled={!!opening}
                onClick={() => void open(doc)}
              >
                {kind(doc) === "HTML" ? (
                  <FileCode2 size={14} />
                ) : (
                  <FileText size={14} />
                )}
                <span>{docTitle(doc)}</span>
                <small>
                  {opening === doc.document_id
                    ? "Opening…"
                    : doc.folder || "Unfiled"}
                </small>
              </button>
            </li>
          ))}
          {docs && !shown.length && (
            <li className="assistant-canvas-picker-note">
              No Markdown, HTML or text files match.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

export function Canvas({
  pages,
  active,
  select,
  close,
  add,
  wide,
  setWide,
}: {
  pages: CanvasPage[];
  active: string;
  select: (title: string) => void;
  close: (title: string) => void;
  add: (page: CanvasPage) => void;
  wide: boolean;
  setWide: (wide: boolean) => void;
}) {
  const [source, setSource] = useState(false),
    [copied, setCopied] = useState(""),
    [picking, setPicking] = useState(false);
  const page = pages.find((item) => item.title === active) || pages[0];
  return (
    <section className="assistant-canvas" aria-label="Canvas">
      <header className="assistant-canvas-header">
        <div
          className="assistant-canvas-tabs"
          role="group"
          aria-label="Canvas pages"
        >
          {pages.map((item) => {
            const Icon = item.format === "html" ? FileCode2 : FileText;
            return (
              <span
                key={item.title}
                className="assistant-canvas-tab"
                data-active={item === page}
              >
                <button
                  type="button"
                  aria-pressed={item === page}
                  title={
                    item.source
                      ? `${item.source.filename} · ${item.source.version}`
                      : item.title
                  }
                  onClick={() => {
                    select(item.title);
                    setCopied("");
                  }}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{item.title}</span>
                </button>
                <button
                  type="button"
                  className="assistant-canvas-close"
                  aria-label={`Close ${item.title}`}
                  onClick={() => close(item.title)}
                >
                  <X size={13} />
                </button>
              </span>
            );
          })}
        </div>
        <div className="assistant-canvas-add">
          <button
            type="button"
            aria-label="Add a file to the canvas"
            title="Add a file from your library"
            aria-expanded={picking}
            onClick={() => setPicking(!picking)}
          >
            <Plus size={15} />
          </button>
          {picking && (
            <LibraryPicker add={add} close={() => setPicking(false)} />
          )}
        </div>
        <div className="assistant-canvas-actions">
          {page && (
            <>
              <button
                type="button"
                aria-pressed={source}
                aria-label={source ? "Show page" : "Show source"}
                title={source ? "Show page" : "Show source"}
                onClick={() => setSource(!source)}
              >
                {source ? <Eye size={15} /> : <Code2 size={15} />}
              </button>
              <button
                type="button"
                aria-label="Copy canvas"
                title={copied || "Copy"}
                onClick={() =>
                  void navigator.clipboard.writeText(page.content).then(
                    () => setCopied("Copied"),
                    () => setCopied("Copy unavailable"),
                  )
                }
              >
                {copied === "Copied" ? <Check size={15} /> : <Copy size={15} />}
              </button>
              <button
                type="button"
                aria-label="Download canvas"
                title={`Download .${extension[page.format]}`}
                onClick={() => download(page)}
              >
                <Download size={15} />
              </button>
            </>
          )}
          <button
            type="button"
            aria-label={wide ? "Show chat beside canvas" : "Widen canvas"}
            title={wide ? "Show chat beside canvas" : "Widen canvas"}
            onClick={() => setWide(!wide)}
          >
            {wide ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </header>
      <div className="assistant-canvas-body">
        {!page ? (
          <div className="assistant-canvas-empty">
            <FileText size={22} aria-hidden="true" />
            <p>
              Add a file from your library with <strong>+</strong>, or ask the
              agent to make a page here.
            </p>
            <button type="button" onClick={() => setPicking(true)}>
              <Plus size={14} /> Add a file
            </button>
          </div>
        ) : (
          <>
            <div
              className="assistant-canvas-page"
              data-format={source ? "source" : page.format}
            >
              {source ? (
                <pre className="assistant-canvas-source">{page.content}</pre>
              ) : page.format === "html" ? (
                <iframe
                  key={page.title}
                  title={page.title}
                  // Agent pages may run scripts in an opaque origin; library files never run, as in the reader.
                  sandbox={page.source ? "" : "allow-scripts"}
                  referrerPolicy="no-referrer"
                  srcDoc={sandboxed(page.content)}
                />
              ) : page.format === "text" ? (
                <pre className="assistant-canvas-source">{page.content}</pre>
              ) : (
                <div className="assistant-canvas-markdown">
                  <Suspense fallback={<pre>{page.content}</pre>}>
                    <Answer text={page.content} />
                  </Suspense>
                </div>
              )}
            </div>
            <p className="assistant-canvas-note">
              {page.source
                ? `From your library · ${page.source.folder || "Unfiled"} · ${page.source.version}`
                : "Made by the agent · temporary, not saved to your library"}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
