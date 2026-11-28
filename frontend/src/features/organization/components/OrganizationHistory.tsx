import { useEffect, useState } from "react";
import {
  api,
  waitForJob,
  useDataRevision,
  type Job,
  type OrganizationHistoryPage as HistoryPage,
} from "../../../shared/api/client";
import { useT, tNow } from "../../../shared/words";

function changedValue(value: unknown): string {
  if (typeof value === "string") return value || tNow("organizationHistory.unfiled");
  if (Array.isArray(value))
    return (
      value.filter((item) => typeof item === "string").join(", ") || tNow("organizationHistory.noTopics")
    );
  if (!value || typeof value !== "object") return "";
  const row = value as Record<string, unknown>;
  return [row.name, row.folder, row.relation, row.document_id, row.version]
    .filter((item) => typeof item === "string")
    .join(" · ");
}
export default function OrganizationHistory({
  documentId,
}: {
  documentId: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false),
    [cursor, setCursor] = useState<string>();
  const [page, setPage] = useState<HistoryPage>(),
    [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const revision = useDataRevision();
  useEffect(() => {
    setCursor(undefined);
  }, [revision, documentId]);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setPage(undefined);
    setError("");
    const params = new URLSearchParams({ id: documentId, limit: "20" });
    if (cursor) params.set("cursor", cursor);
    api<HistoryPage | Job<HistoryPage>>(
      "organization-history?" + params,
      undefined,
      controller.signal,
    )
      .then(async (result) =>
        "job_id" in result
          ? await waitForJob(result, controller.signal)
          : result,
      )
      .then((result) => {
        if (!controller.signal.aborted) setPage(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [open, documentId, cursor, retry, revision]);
  return (
    <details
      className="organization-history"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>{t("organizationHistory.organizationAndConnectionHistory")}</summary>
      {open && (
        <>
          <p className="secondary">
            {t("organizationHistory.recordedChangesToThisFile")}</p>
          <button
            onClick={() => {
              setCursor(undefined);
              setRetry((n) => n + 1);
            }}
          >
            {t("organizationHistory.refreshOrganizationHistory")}</button>
          {error ? (
            <p role="alert">
              {error}{" "}
              <button
                onClick={() => {
                  setCursor(undefined);
                  setRetry((n) => n + 1);
                }}
              >
                {t("organizationHistory.reloadHistory")}</button>
            </p>
          ) : !page ? (
            <p role="status">{t("organizationHistory.loadingHistory")}</p>
          ) : (
            <>
              {!page.entries.length && <p>{t("organizationHistory.noSavedChangesWereReturned")}</p>}
              <ol>
                {page.entries.map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.action}</strong> ·{" "}
                    {entry.version || t("organizationHistory.versionNotRecorded")}
                    <p>{entry.reason || t("organizationHistory.reasonNotRecorded")}</p>
                    {changedValue(entry.value) && (
                      <p>{t("organizationHistory.recordedValue")}{" "}{changedValue(entry.value)}</p>
                    )}
                    {entry.effective_owner !== undefined && (
                      <p>
                        {t("organizationHistory.project")}{" "}{entry.effective_owner?.name || t("organizationHistory.unassigned")}
                      </p>
                    )}
                    {entry.target_document_id && (
                      <p>
                        {t("organizationHistory.connectedFile")}{" "}{entry.target_document_id} ·{" "}
                        {entry.target_version || t("organizationHistory.versionNotRecorded")}
                      </p>
                    )}
                    <small>
                      {entry.actor || t("organizationHistory.reviewerNotRecorded")} ·{" "}
                      {entry.timestamp || t("organizationHistory.dateNotRecorded")}
                    </small>
                  </li>
                ))}
              </ol>
              {page.limitations?.map((note) => (
                <p className="secondary" key={note}>
                  {note}
                </p>
              ))}
              {cursor && (
                <button onClick={() => setCursor(undefined)}>
                  {t("organizationHistory.firstHistoryPage")}</button>
              )}
              {page.has_more && (
                <button
                  onClick={() => setCursor(page.next_cursor || undefined)}
                >
                  {t("organizationHistory.nextHistoryPage")}</button>
              )}
            </>
          )}
        </>
      )}
    </details>
  );
}
