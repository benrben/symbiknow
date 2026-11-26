import { useEffect, useState } from "react";
import {
  api,
  type FactChange,
  type FactChangeCounts,
  type FactChanges as Changes,
} from "../../../shared/api/client";

const SHOWN = 40;

export function factChangeSummary(counts: FactChangeCounts) {
  const parts = [];
  if (counts.changed)
    parts.push(`${counts.changed} fact${counts.changed === 1 ? "" : "s"} changed`);
  if (counts.added) parts.push(`${counts.added} added`);
  if (counts.removed) parts.push(`${counts.removed} removed`);
  return parts.join(" · ") || "No facts changed";
}

function Row({ item }: { item: FactChange }) {
  if (item.kind === "changed")
    return (
      <li data-kind="changed">
        <del>{item.old}</del>
        <span aria-hidden="true"> → </span>
        <ins>{item.new}</ins>
      </li>
    );
  return (
    <li data-kind={item.kind}>
      <span className="fact-change-kind">{item.kind === "added" ? "Added" : "Removed"}</span>{" "}
      {item.kind === "added" ? item.new : item.old}
    </li>
  );
}

/** What changed since the previous version, judged line by line by Symbiknow's local change sense. */
export default function FactChanges(p: {
  documentId: string;
  version: string;
  counts: FactChangeCounts;
}) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [data, setData] = useState<Changes>();
  const [error, setError] = useState("");
  useEffect(() => {
    setOpen(false);
    setAll(false);
    setData(undefined);
    setError("");
  }, [p.documentId, p.version]);
  useEffect(() => {
    if (!open || data) return;
    let live = true;
    api<Changes>(
      `changes?id=${encodeURIComponent(p.documentId)}&version=${encodeURIComponent(p.version)}`,
    )
      .then((result) => live && setData(result))
      .catch((e) => live && setError((e as Error).message));
    return () => {
      live = false;
    };
  }, [open, data, p.documentId, p.version]);
  const summary = factChangeSummary(p.counts);
  const listed = p.counts.changed + p.counts.added + p.counts.removed;
  if (!listed) return <p className="fact-changes secondary">{summary}</p>;
  const items = (data?.items || []).filter((i) =>
    ["changed", "added", "removed"].includes(i.kind),
  );
  const reworded = p.counts.same_fact;
  return (
    <div className="fact-changes">
      <button
        type="button"
        className="fact-changes-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {summary}
      </button>
      {open && (
        <div className="fact-changes-list" role="region" aria-label={`What changed in ${p.version}`}>
          {error ? (
            <p role="alert">Could not load the changes: {error}</p>
          ) : !data ? (
            <p className="secondary">Loading…</p>
          ) : (
            <>
              <p className="secondary">
                Since {data.previous || "the previous version"}
                {reworded
                  ? ` · ${reworded} reworded line${reworded === 1 ? "" : "s"} kept the same fact`
                  : ""}
              </p>
              <ul>
                {(all ? items : items.slice(0, SHOWN)).map((item, i) => (
                  <Row item={item} key={i} />
                ))}
              </ul>
              {!all && items.length > SHOWN && (
                <button type="button" onClick={() => setAll(true)}>
                  Show all {items.length}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
