import { useEffect, useId, useState } from "react";
import { NotebookPen } from "lucide-react";
import { fetchNotes, useDataRevision, type Doc, type LineNote, type NoteStatus } from "../../shared/api/client";
import { useT, tNow, type WordKey } from "../../shared/words";
import { OpenNote } from "../notes/DocumentNotes";
import { WrittenBy } from "./WrittenBy";
import "../notes/notes.css";
import "./brain.css";

const STATUSES: { value: NoteStatus; label: WordKey }[] = [
  { value: "open", label: "freshness.statusOpen" },
  { value: "applied", label: "freshness.statusApplied" },
  { value: "rejected", label: "freshness.statusRejected" },
  { value: "orphan", label: "freshness.statusDeleted" },
];

/** Freshness: every note pinned to a line, grouped by file. Open ones can be checked here; closed ones show who closed them. */
export default function FreshnessPanel({ onOpen }: { onOpen: (doc: Doc) => void }) {
  const t = useT();
  const id = useId();
  const revision = useDataRevision();
  const [status, setStatus] = useState<NoteStatus>("open");
  const [notes, setNotes] = useState<LineNote[]>([]);
  const [ready, setReady] = useState("");
  const [error, setError] = useState("");
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    fetchNotes(undefined, status, c.signal)
      .then((page) => { if (!c.signal.aborted) { setNotes(page.notes ?? []); setReady(status); } })
      .catch((e) => { if (e.name !== "AbortError") setError((e as Error).message); });
    return () => c.abort();
  }, [status, revision, again]);
  const groups = new Map<string, LineNote[]>();
  for (const n of ready === status ? notes : []) groups.set(n.document_id, [...(groups.get(n.document_id) || []), n]);
  const docOf = (n: LineNote): Doc => ({ document_id: n.document_id, version: n.version, filename: n.filename || tNow("libraryNotes.file"), mime_type: n.mime_type || "text/plain" });
  return (
    <section className="brain-panel freshness-panel" aria-labelledby={id + "-title"}>
      <header className="brain-panel-heading">
        <NotebookPen size={20} aria-hidden="true" />
        <div>
          <h2 id={id + "-title"}>{t("freshness.title")}</h2>
          <p className="secondary">{t("freshness.intro")}</p>
        </div>
      </header>
      <div className="brain-segments" role="group" aria-label={t("freshness.filter")}>
        {STATUSES.map((s) => (
          <button key={s.value} type="button" aria-pressed={status === s.value} onClick={() => setStatus(s.value)}>{t(s.label)}</button>
        ))}
      </div>
      {error && (
        <p className="notice error" role="alert">{error} <button onClick={() => setAgain((n) => n + 1)}>{t("freshness.retry")}</button></p>
      )}
      {!error && ready === status && !notes.length && <p className="secondary" role="status">{t("freshness.empty")}</p>}
      {[...groups].map(([docId, list]) => {
        const doc = docOf(list[0]);
        return (
          <section className="note-group" key={docId} aria-label={doc.filename}>
            <h3>
              <button type="button" className="link-button" onClick={() => onOpen(doc)}>{doc.filename}</button>
            </h3>
            <ul className="note-list">
              {list.map((n) =>
                n.status === "open" ? (
                  <OpenNote key={n.id} note={n} onChecked={() => setAgain((v) => v + 1)} onOpenFile={(d) => onOpen(d)} />
                ) : (
                  <li className="note" key={n.id} data-kind={n.kind}>
                    <p className="note-message">
                      <strong>{t(n.status === "applied" ? "documentNotes.applied" : n.status === "rejected" ? "documentNotes.notNeeded" : "documentNotes.lineDeleted")}</strong>
                      {n.resolved_by ? " " + t("documentNotes.by", { name: n.resolved_by }) : ""}
                      {n.reason ? `: ${n.reason}` : ""}
                    </p>
                    <blockquote className="note-line"><small>{t("documentNotes.line")} {n.line_number}</small>{n.line}</blockquote>
                    <WrittenBy record={n} />
                    {n.resolved_written_by && <WrittenBy value={n.resolved_written_by} />}
                  </li>
                ),
              )}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
