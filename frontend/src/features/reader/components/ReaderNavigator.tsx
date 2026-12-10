import { useEffect, useRef, useState } from "react";
import { usePathLabels } from "../../../shared/host";
import { Folder, Search } from "lucide-react";
import { DocumentIcon as FileText } from "../../../shared/components/KnowledgeIcons";
import { contextualTitle } from "../../library/presentation";
import { api, title, type Doc, type Library } from "../../../shared/api/client";
import { useT } from "../../../shared/words";

export default function ReaderNavigator(p: {
  doc: Doc;
  docs: Doc[];
  search: boolean;
  group?: string;
  revision: string;
  onOpen: (doc: Doc) => void;
}) {
  const t = useT();
  const paths = usePathLabels();
  const [result, setResult] = useState<Library>();
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);
  const cursors = useRef<(string | undefined)[]>([undefined]);
  const [retry, setRetry] = useState(0);
  const folder = p.doc.folder || "";
  useEffect(() => {
    setPage(0);
    cursors.current = [undefined];
    setQuery("");
    setResult(undefined);
  }, [folder, p.search, p.group, p.revision]);
  useEffect(() => {
    if (p.search) return;
    const c = new AbortController();
    setBusy(true);
    setError("");
    const params = new URLSearchParams({
      folder,
      limit: "60",
      sort: "filename",
    });
    if (p.group) params.set("group", p.group);
    // Pages remain bounded while every file in a large folder stays reachable.
    const cursor = cursors.current[page];
    if (cursor) params.set("cursor", cursor);
    api<Library>("library?" + params, undefined, c.signal)
      .then((r) => {
        if (!c.signal.aborted) {
          cursors.current[page + 1] = r.next_cursor || undefined;
          setResult(r);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) {
          if (page > 0 && /cursor/i.test(e.message)) {
            cursors.current = [undefined];
            setPage(0);
          } else setError(e.message);
        }
      })
      .finally(() => {
        if (!c.signal.aborted) setBusy(false);
      });
    return () => c.abort();
  }, [folder, p.search, p.group, p.revision, page, retry]);
  const loaded = p.search
    ? p.docs
    : result?.documents || p.docs.filter((d) => (d.folder || "") === folder);
  const docs = loaded.some((d) => d.document_id === p.doc.document_id)
    ? loaded
    : [p.doc, ...loaded];
  const filtered = docs.filter((d) =>
    title(d).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <nav className="reader-navigator" aria-label={t("readerNavigator.readerFileNavigation")}>
      <div className="reader-navigation-heading">
        <Folder size={17} />
        <strong title={paths.label(folder)}>
          {p.search ? t("readerNavigator.searchResults") : folder ? paths.label(folder) : t("readerNavigator.unfiled")}
        </strong>
      </div>
      <label className="reader-file-search">
        <Search size={15} />
        <input
          aria-label={t("readerNavigator.findAFileInReader")}
          placeholder={t("readerNavigator.findAFile")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p className="reader-navigation-count">
        {p.search
          ? t("readerNavigator.matchesCount", { count: loaded.length })
          : t("readerNavigator.rangeOfFiles", { from: loaded.length ? page * 60 + 1 : 0, to: page * 60 + loaded.length, total: result?.total ?? loaded.length })}
        {busy ? t("readerNavigator.loading") : ""}
      </p>
      {error && (
        <p role="alert">
          {t("readerNavigator.filesUnavailable")}{" "}
          <button onClick={() => setRetry((n) => n + 1)}>{t("readerNavigator.retry")}</button>
        </p>
      )}
      <div className="reader-file-list">
        {filtered.map((d) => (
          <button
            key={d.document_id}
            title={d.filename}
            aria-label={t("readerNavigator.readFile", { name: d.filename })}
            aria-current={
              d.document_id === p.doc.document_id ? "page" : undefined
            }
            onClick={() => p.onOpen(d)}
          >
            <FileText size={17} />
            <span>{contextualTitle(d.filename, d.folder)}</span>
          </button>
        ))}
        {!filtered.length && (
          <p className="secondary">{t("readerNavigator.noMatchingLoadedFiles")}</p>
        )}
      </div>
      {!p.search && (page > 0 || result?.has_more) && (
        <div className="reader-navigation-more">
          <button
            disabled={busy || page === 0}
            onClick={() => setPage((n) => Math.max(0, n - 1))}
          >
            {t("readerNavigator.previousFiles")}</button>
          <button
            disabled={busy || !result?.has_more || !cursors.current[page + 1]}
            onClick={() => setPage((n) => n + 1)}
          >
            {t("readerNavigator.nextFiles")}</button>
          <p>
            {t("readerNavigator.fileSearchFiltersThisPage")}</p>
        </div>
      )}
    </nav>
  );
}
