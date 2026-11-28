import { useEffect, useId, useRef, useState } from "react";
import { Crosshair, Search } from "lucide-react";
import { fetchFocus, writtenByOf, type FocusResult } from "../../shared/api/client";
import { useT } from "../../shared/words";
import { WrittenBy } from "./WrittenBy";
import type { DocRef } from "./types";
import "./brain.css";

const LIMIT = 6;

/** Type what you are working on: the most related files and passages come back with the open notes on them. */
export default function FocusPanel({ onOpen, initialTask = "" }: { onOpen: (ref: DocRef, evidenceId?: string) => void; initialTask?: string }) {
  const t = useT();
  const id = useId();
  const [task, setTask] = useState(initialTask);
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<FocusResult>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => controller.current?.abort(), []);

  async function run(text: string) {
    const wanted = text.trim();
    if (!wanted) return;
    controller.current?.abort();
    const c = (controller.current = new AbortController());
    setBusy(true);
    setError("");
    setAsked(wanted);
    try {
      const found = await fetchFocus(wanted, LIMIT, c.signal);
      if (!c.signal.aborted) setResult(found);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      if (!c.signal.aborted) setBusy(false);
    }
  }
  useEffect(() => {
    if (initialTask.trim()) void run(initialTask);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="brain-panel focus-panel" aria-labelledby={id + "-title"}>
      <header className="brain-panel-heading">
        <Crosshair size={20} aria-hidden="true" />
        <div>
          <h2 id={id + "-title"}>{t("focus.title")}</h2>
          <p className="secondary">{t("focus.intro")}</p>
        </div>
      </header>
      <form
        className="brain-form"
        onSubmit={(event) => {
          event.preventDefault();
          void run(task);
        }}
      >
        <label htmlFor={id + "-task"}>{t("focus.taskLabel")}</label>
        <div className="brain-form-row">
          <textarea
            id={id + "-task"}
            rows={2}
            value={task}
            maxLength={1000}
            placeholder={t("focus.taskPlaceholder")}
            onChange={(event) => setTask(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void run(task);
              }
            }}
          />
          <button type="submit" className="primary" disabled={busy || !task.trim()}>
            <Search size={15} aria-hidden="true" /> {busy ? t("focus.running") : t("focus.run")}
          </button>
        </div>
      </form>
      {error && (
        <p className="notice error" role="alert">
          {error} <button onClick={() => void run(asked || task)}>{t("focus.retry")}</button>
        </p>
      )}
      {result && !error && (
        <div aria-live="polite">
          <p className="secondary" role="status">
            {result.documents.length
              ? t("focus.resultsFor", { count: result.documents.length, task: result.task })
              : t("focus.nothingFound", { task: result.task })}
          </p>
          <ol className="focus-results">
            {result.documents.map((doc) => (
              <li className="focus-result" key={doc.document_id}>
                <div className="focus-result-head">
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => onOpen(doc, doc.passages[0]?.evidence_id)}
                    title={t("focus.openFile", { name: doc.filename })}
                  >
                    {doc.filename}
                  </button>
                  <small>{doc.version}</small>
                  <WrittenBy record={doc} />
                  {doc.open_notes.length > 0 && (
                    <span className="status-pill" title={t("focus.openNotesOnFile", { count: doc.open_notes.length })}>
                      {t("focus.notesCount", { count: doc.open_notes.length })}
                    </span>
                  )}
                </div>
                {doc.passages.map((passage) => (
                  <blockquote className="focus-passage" key={passage.evidence_id}>
                    <button type="button" onClick={() => onOpen(doc, passage.evidence_id)} title={t("focus.openPassage")}>
                      {passage.text.length > 320 ? passage.text.slice(0, 320) + "…" : passage.text}
                    </button>
                  </blockquote>
                ))}
                {doc.open_notes.length > 0 && (
                  <ul className="focus-notes" aria-label={t("focus.openNotes")}>
                    {doc.open_notes.map((note) => (
                      <li key={note.id} data-kind={note.kind}>
                        <small>{t("focus.lineNumber", { number: note.line_number })}</small>
                        <span>{note.message}</span>
                        <WrittenBy record={note} />
                        {!writtenByOf(note) && note.kind === "agent" && note.author && <small>{t("focus.leftBy", { name: note.author })}</small>}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
