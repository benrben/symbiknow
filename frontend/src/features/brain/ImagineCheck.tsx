import { useId, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { fetchImagine, type AffectedLine } from "../../shared/api/client";
import { useT } from "../../shared/words";
import type { DocRef } from "./types";
import "./brain.css";

/**
 * Before you edit a line: which other current lines still state the old fact. It saves nothing.
 * `selection()` lets the reader offer the text the person has selected as the old line.
 */
export default function ImagineCheck({ onOpen, selection }: { onOpen: (ref: DocRef) => void; selection?: () => string }) {
  const t = useT();
  const id = useId();
  const [oldLine, setOldLine] = useState("");
  const [newLine, setNewLine] = useState("");
  const [lines, setLines] = useState<AffectedLine[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | undefined>(undefined);
  async function run() {
    if (!oldLine.trim() || !newLine.trim()) return;
    controller.current?.abort();
    const c = (controller.current = new AbortController());
    setBusy(true);
    setError("");
    try {
      const r = await fetchImagine(oldLine.trim(), newLine.trim(), c.signal);
      if (!c.signal.aborted) setLines(r.lines);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      if (!c.signal.aborted) setBusy(false);
    }
  }
  return (
    <details className="imagine-check">
      <summary><Lightbulb size={14} aria-hidden="true" /> {t("imagine.title")}</summary>
      <form className="brain-form" onSubmit={(event) => { event.preventDefault(); void run(); }}>
        <p className="secondary">{t("imagine.intro")}</p>
        <label htmlFor={id + "-old"}>{t("imagine.oldLabel")}</label>
        <textarea id={id + "-old"} rows={2} value={oldLine} maxLength={2000} onChange={(e) => setOldLine(e.target.value)} />
        {selection && (
          <button type="button" className="link-button" onClick={() => { const text = selection().trim(); if (text) setOldLine(text); }}>
            {t("imagine.useSelection")}
          </button>
        )}
        <label htmlFor={id + "-new"}>{t("imagine.newLabel")}</label>
        <textarea id={id + "-new"} rows={2} value={newLine} maxLength={2000} onChange={(e) => setNewLine(e.target.value)} />
        <div className="note-actions">
          <button type="submit" className="primary" disabled={busy || !oldLine.trim() || !newLine.trim()}>
            {busy ? t("imagine.running") : t("imagine.run")}
          </button>
        </div>
      </form>
      {error && <p className="notice error" role="alert">{error}</p>}
      {lines && !error && (
        <div aria-live="polite">
          <p className="secondary" role="status">{lines.length ? t("imagine.found", { count: lines.length }) : t("imagine.none")}</p>
          <ul className="imagine-lines">
            {lines.map((l) => (
              <li key={l.document_id + ":" + l.line_number}>
                <button type="button" className="link-button" onClick={() => onOpen(l)}>{l.filename}</button>
                <small>{l.version} · {t("imagine.lineNumber", { number: l.line_number })}</small>
                <span className="imagine-line">{l.line}</span>
                {l.details.length > 0 && <small>{t("imagine.stillStates", { details: l.details.join(", ") })}</small>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </details>
  );
}
