import { useEffect, useState } from "react";
import {
  api,
  type FactChange,
  type FactChangeCounts,
  type FactChanges as Changes,
} from "../../../shared/api/client";
import { useT, defaultT, type T } from "../../../shared/words";

const SHOWN = 40;

export function factChangeSummary(counts: FactChangeCounts, t: T = defaultT) {
  const parts = [];
  if (counts.changed) parts.push(t("factChanges.factsChanged", { count: counts.changed }));
  if (counts.added) parts.push(t("factChanges.addedCount", { count: counts.added }));
  if (counts.removed) parts.push(t("factChanges.removedCount", { count: counts.removed }));
  return parts.join(" · ") || t("factChanges.noFactsChanged");
}

function Row({ item }: { item: FactChange }) {
  const t = useT();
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
      <span className="fact-change-kind">{item.kind === "added" ? t("factChanges.added") : t("factChanges.removed")}</span>{" "}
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
  const t = useT();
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
  const summary = factChangeSummary(p.counts, t);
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
        <div className="fact-changes-list" role="region" aria-label={t("factChanges.whatChangedIn", { version: p.version })}>
          {error ? (
            <p role="alert">{t("factChanges.couldNotLoadTheChanges")}{" "}{error}</p>
          ) : !data ? (
            <p className="secondary">{t("factChanges.loading")}</p>
          ) : (
            <>
              <p className="secondary">
                {t("factChanges.since")}{" "}{data.previous || t("factChanges.thePreviousVersion")}
                {reworded
                  ? " · " + t("factChanges.rewordedKeptTheSameFact", { count: reworded })
                  : ""}
              </p>
              <ul>
                {(all ? items : items.slice(0, SHOWN)).map((item, i) => (
                  <Row item={item} key={i} />
                ))}
              </ul>
              {!all && items.length > SHOWN && (
                <button type="button" onClick={() => setAll(true)}>
                  {t("factChanges.showAll")}{" "}{items.length}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
