import { useEffect, useId, useState } from "react";
import {
  checkNote,
  fetchNotes,
  useDataRevision,
  type Doc,
  type LineNote,
} from "../../shared/api/client";
import "./notes.css";
import { useT, tNow, type WordKey } from "../../shared/words";
import { WrittenBy } from "../brain/WrittenBy";

/** The file a note's proof points to, as a Doc the reader can open at that saved version. */
export function proofDoc(note: LineNote): Doc | undefined {
  const { document_id, version, filename } = note.proof as {
    document_id?: string;
    version?: string;
    filename?: string;
  };
  if (!document_id || !version) return undefined;
  return { document_id, version, filename: filename || tNow("documentNotes.changedFile"), mime_type: "text/plain" };
}

const closedLabel: Record<string, WordKey> = {
  applied: "documentNotes.applied",
  rejected: "documentNotes.notNeeded",
  orphan: "documentNotes.lineDeleted",
};

function NoteLine({ note }: { note: LineNote }) {
  const t = useT();
  return (
    <blockquote className="note-line">
      <small>{t("documentNotes.line")}{" "}{note.line_number}</small>
      {note.line}
    </blockquote>
  );
}

export function OpenNote({
  note,
  onChecked,
  onOpenFile,
}: {
  note: LineNote;
  onChecked: () => void;
  onOpenFile: (doc: Doc) => void;
}) {
  const t = useT();
  const [outcome, setOutcome] = useState<"applied" | "rejected">();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();
  const proof = note.proof as { old?: string; new?: string; filename?: string; version?: string };
  const source = proofDoc(note);

  async function save() {
    if (!outcome || busy || !reason.trim()) return;
    setBusy(true);
    setError("");
    try {
      await checkNote(note.id, outcome, reason.trim());
      setOutcome(undefined);
      setReason("");
      onChecked();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="note" data-kind={note.kind}>
      <p className="note-message">{note.message}</p>
      <NoteLine note={note} />
      {note.kind === "may_be_outdated" && source && (
        <p className="note-proof">
          {proof.old && proof.new && (
            <span>
              <del>{proof.old}</del>
              <span aria-hidden="true"> → </span>
              <ins>{proof.new}</ins>
            </span>
          )}
          <button type="button" className="link-button" onClick={() => onOpenFile(source)}>
            {t("documentNotes.see")}{" "}{source.filename} {source.version}
          </button>
        </p>
      )}
      {note.kind === "agent" && <small className="note-author">{t("documentNotes.leftBy")}{" "}{note.author}</small>}
      <WrittenBy record={note} />
      {outcome ? (
        <form
          className="note-check"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label htmlFor={id}>
            {outcome === "applied" ? t("documentNotes.whatDidYouDo") : t("documentNotes.whyIsItNotNeeded")}
          </label>
          <textarea
            id={id}
            rows={2}
            value={reason}
            required
            onChange={(event) => setReason(event.target.value)}
          />
          {error && <p role="alert">{t("documentNotes.couldNotSave")}{" "}{error}</p>}
          <div className="note-actions">
            <button type="submit" className="primary" disabled={busy || !reason.trim()}>
              {busy ? t("documentNotes.saving") : outcome === "applied" ? t("documentNotes.saveAsApplied") : t("documentNotes.saveAsNotNeeded")}
            </button>
            <button type="button" disabled={busy} onClick={() => setOutcome(undefined)}>
              {t("documentNotes.cancel")}</button>
          </div>
        </form>
      ) : (
        <div className="note-actions">
          <button type="button" onClick={() => setOutcome("applied")}>
            {t("documentNotes.markApplied")}</button>
          <button type="button" onClick={() => setOutcome("rejected")}>
            {t("documentNotes.notNeeded")}</button>
        </div>
      )}
    </li>
  );
}

/** Notes on lines of one file. They never change the file; a person checks each one and says why. */
export default function DocumentNotes(p: { doc: Doc; onOpenFile: (doc: Doc) => void }) {
  const t = useT();
  const revision = useDataRevision();
  const [notes, setNotes] = useState<LineNote[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [again, setAgain] = useState(0);
  const key = p.doc.document_id;
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetchNotes(key, "all", controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setNotes(page.notes ?? []);
        setLoaded(key);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError((e as Error).message);
      });
    return () => controller.abort();
  }, [key, revision, again]);
  useEffect(() => setShowClosed(false), [key]);

  const current = loaded === key ? notes : [];
  const open = current.filter((n) => n.status === "open");
  const closed = current.filter((n) => n.status !== "open");
  if (!error && !current.length) return null;
  return (
    <section className="notes" aria-label={t("documentNotes.notes")}>
      <h3>
        {t("documentNotes.notes")}{open.length > 0 && <span className="notes-count">{open.length}</span>}
      </h3>
      {error && (
        <p role="alert">
          {t("documentNotes.notesCouldNotBeLoaded")}{" "}{error}{" "}
          <button type="button" onClick={() => setAgain((n) => n + 1)}>
            {t("documentNotes.retry")}</button>
        </p>
      )}
      {!error && !open.length && <p className="secondary">{t("documentNotes.noOpenNotesOnThis")}</p>}
      {open.length > 0 && (
        <ul className="note-list">
          {open.map((n) => (
            <OpenNote
              key={n.id}
              note={n}
              onChecked={() => setAgain((v) => v + 1)}
              onOpenFile={p.onOpenFile}
            />
          ))}
        </ul>
      )}
      {closed.length > 0 && (
        <>
          <button
            type="button"
            className="link-button"
            aria-expanded={showClosed}
            onClick={() => setShowClosed((v) => !v)}
          >
            {showClosed ? t("documentNotes.hideClosed", { count: closed.length }) : t("documentNotes.showClosed", { count: closed.length })}
          </button>
          {showClosed && (
            <ul className="note-list note-closed">
              {closed.map((n) => (
                <li className="note" key={n.id}>
                  <p className="note-message">
                    <strong>{closedLabel[n.status] ? t(closedLabel[n.status]) : n.status}</strong>
                    {n.resolved_by ? " " + t("documentNotes.by", { name: n.resolved_by }) : ""}
                    {n.reason ? `: ${n.reason}` : ""}
                  </p>
                  <WrittenBy record={n} />
                  {n.resolved_written_by && <WrittenBy value={n.resolved_written_by} />}
                  <NoteLine note={n} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
