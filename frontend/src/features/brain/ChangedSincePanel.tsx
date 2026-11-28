import { useEffect, useId, useState } from "react";
import { History } from "lucide-react";
import { fetchChangedSince, type ChangedSince } from "../../shared/api/client";
import { useT } from "../../shared/words";
import { WrittenBy } from "./WrittenBy";
import type { DocRef } from "./types";
import "./brain.css";

const HOUR = 3600_000;
const toLocalInput = (ms: number) => {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
};

/** "What changed since ...": every saved version after a time, with the facts that changed (old to new). */
export default function ChangedSincePanel({ onOpen }: { onOpen: (ref: DocRef) => void }) {
  const t = useT();
  const id = useId();
  const [since, setSince] = useState(() => toLocalInput(Date.now() - 7 * 24 * HOUR));
  const [result, setResult] = useState<ChangedSince>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const when = new Date(since);
    if (Number.isNaN(when.getTime())) return;
    const c = new AbortController();
    setBusy(true);
    setError("");
    fetchChangedSince(when.toISOString(), 100, c.signal)
      .then((r) => { if (!c.signal.aborted) setResult(r); })
      .catch((e) => { if (e.name !== "AbortError") setError((e as Error).message); })
      .finally(() => { if (!c.signal.aborted) setBusy(false); });
    return () => c.abort();
  }, [since, again]);
  const presets: [string, number][] = [
    [t("changes.lastDay"), 24 * HOUR],
    [t("changes.lastWeek"), 7 * 24 * HOUR],
    [t("changes.lastMonth"), 30 * 24 * HOUR],
  ];
  return (
    <section className="brain-panel changes-panel" aria-labelledby={id + "-title"}>
      <header className="brain-panel-heading">
        <History size={20} aria-hidden="true" />
        <div>
          <h2 id={id + "-title"}>{t("changes.title")}</h2>
          <p className="secondary">{t("changes.intro")}</p>
        </div>
      </header>
      <div className="brain-form changes-controls">
        <label htmlFor={id + "-since"}>{t("changes.since")}</label>
        <div className="brain-form-row">
          <input id={id + "-since"} type="datetime-local" value={since} max={toLocalInput(Date.now())} onChange={(e) => e.target.value && setSince(e.target.value)} />
          {presets.map(([label, ms]) => (
            <button key={label} type="button" onClick={() => setSince(toLocalInput(Date.now() - ms))}>{label}</button>
          ))}
        </div>
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error} <button onClick={() => setAgain((n) => n + 1)}>{t("changes.retry")}</button>
        </p>
      )}
      {busy && !result && <p className="loading" role="status">{t("changes.loading")}</p>}
      {result && !error && (
        <div aria-live="polite">
          <p className="secondary" role="status">{t("changes.count", { count: result.count })}</p>
          <ol className="changes-list">
            {result.versions.map((v) => (
              <li className="changes-version" key={v.document_id + v.version}>
                <div className="focus-result-head">
                  <button type="button" className="link-button" onClick={() => onOpen(v)}>{v.filename || v.document_id}</button>
                  <small>{v.previous ? `${v.previous} → ${v.version}` : v.version}</small>
                  <WrittenBy record={v} />
                  {v.notes_created > 0 && <span className="status-pill">{t("changes.notesCreated", { count: v.notes_created })}</span>}
                </div>
                {v.changed.length > 0 ? (
                  <ul className="changes-facts">
                    {v.changed.map((c, i) => (
                      <li key={i}>
                        <del>{c.old}</del>
                        <span aria-hidden="true"> → </span>
                        <ins>{c.new}</ins>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="secondary">{t("changes.noFactChanged")}</p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
