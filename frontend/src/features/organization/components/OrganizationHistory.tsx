import { useEffect, useState } from "react";
import { api, useDataRevision } from "../../../shared/api/client";
import { useT } from "../../../shared/words";
import { usePathLabels } from "../../../shared/host";
import { WrittenBy } from "../../brain/WrittenBy";

/** One change of folder or group, as the brain records it. */
type Entry = {
  id: number;
  document_id: string;
  old_folder: string;
  new_folder: string;
  old_group: string;
  new_group: string;
  written_by?: unknown;
  created_at: string;
};

export default function OrganizationHistory({ documentId }: { documentId: string }) {
  const t = useT();
  const paths = usePathLabels();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const revision = useDataRevision();
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setEntries(undefined);
    setError("");
    api<{ history: Entry[] }>(
      "organization-history?" + new URLSearchParams({ id: documentId, limit: "50" }),
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setEntries(result.history);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [open, documentId, retry, revision]);
  const folder = (value: string) => (value ? paths.label(value) : t("organizationHistory.unfiled"));
  return (
    <details className="organization-history" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{t("organizationHistory.organizationAndConnectionHistory")}</summary>
      {open && (
        <>
          <p className="secondary">{t("organizationHistory.recordedChangesToThisFile")}</p>
          {error ? (
            <p role="alert">
              {error}{" "}
              <button onClick={() => setRetry((n) => n + 1)}>{t("organizationHistory.reloadHistory")}</button>
            </p>
          ) : !entries ? (
            <p role="status">{t("organizationHistory.loadingHistory")}</p>
          ) : (
            <>
              {!entries.length && <p>{t("organizationHistory.noSavedChangesWereReturned")}</p>}
              <ol>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    {entry.old_folder !== entry.new_folder && (
                      <p>{t("organizationHistory.folderMoved", { from: folder(entry.old_folder), to: folder(entry.new_folder) })}</p>
                    )}
                    {entry.old_group !== entry.new_group && (
                      <p>{t("organizationHistory.groupChanged", { from: entry.old_group || "—", to: entry.new_group || "—" })}</p>
                    )}
                    <small>
                      {entry.created_at ? new Date(entry.created_at).toLocaleString() : t("organizationHistory.dateNotRecorded")}
                    </small>{" "}
                    <WrittenBy record={entry} />
                  </li>
                ))}
              </ol>
            </>
          )}
        </>
      )}
    </details>
  );
}
