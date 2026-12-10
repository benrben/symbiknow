import { useId, useRef, useState, type ComponentProps } from "react";
import { usePathLabels } from "../../shared/host";
import { ArrowDownToLine, Upload } from "lucide-react";
import { api, rebaseUrl, waitForJob, type Doc, type Library } from "../../shared/api/client";
import { useT } from "../../shared/words";
import TransferPanel, { ImportFormats } from "../transfers/TransferPanel";
import "./brain.css";

/** Transfers: bring files in (uploads with their progress) and take whole folders out as one archive. */
export default function TransfersPanel(p: {
  onPick: () => void;
  maxFileBytes: number;
  folders: string[];
  transfers: ComponentProps<typeof TransferPanel>;
}) {
  const t = useT();
  const paths = usePathLabels();
  const id = useId();
  const [folder, setFolder] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const running = useRef(false);

  async function download() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const documents: { document_id: string; version: string }[] = [];
      let cursor: string | undefined;
      do {
        const query = new URLSearchParams({ limit: "60", folder });
        if (cursor) query.set("cursor", cursor);
        const page = await api<Library>("library?" + query);
        documents.push(...page.documents.map((d: Doc) => ({ document_id: d.document_id, version: d.version })));
        cursor = page.has_more ? page.next_cursor || undefined : undefined;
      } while (cursor && documents.length < 500);
      if (!documents.length) { setMessage(t("transfers.folderEmpty")); return; }
      const started = await api<{ job_id?: string; url?: string }>("bulk-download", { prepare: true, documents });
      const done = started.job_id ? await waitForJob<{ url: string }>(started as never) : (started as { url: string });
      const link = document.createElement("a");
      link.href = rebaseUrl(done.url);
      link.download = t("transfers.archiveName");
      link.click();
      setMessage(t("transfers.downloadStarted", { count: documents.length }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="brain-panel transfers-panel" aria-labelledby={id + "-title"}>
      <header className="brain-panel-heading">
        <Upload size={20} aria-hidden="true" />
        <div>
          <h2 id={id + "-title"}>{t("transfers.title")}</h2>
          <p className="secondary">{t("transfers.intro")}</p>
        </div>
      </header>
      <h3>{t("transfers.importHeading")}</h3>
      <div className="brain-dropzone">
        <p>{t("transfers.dropHint")}</p>
        <button type="button" className="primary" onClick={p.onPick}><Upload size={15} aria-hidden="true" /> {t("transfers.choose")}</button>
      </div>
      <ImportFormats maxFileBytes={p.maxFileBytes} />
      <TransferPanel {...p.transfers} />
      <h3>{t("transfers.downloadHeading")}</h3>
      <div className="brain-form">
        <label htmlFor={id + "-folder"}>{t("transfers.folderLabel")}</label>
        <div className="brain-form-row">
          <select id={id + "-folder"} value={folder} onChange={(e) => setFolder(e.target.value)}>
            <option value="">{t("transfers.unfiledOption")}</option>
            {p.folders.map((f) => <option key={f} value={f}>{paths.label(f)}</option>)}
          </select>
          <button type="button" disabled={busy} onClick={() => void download()}>
            <ArrowDownToLine size={15} aria-hidden="true" /> {busy ? t("transfers.preparing") : t("transfers.download")}
          </button>
        </div>
      </div>
      {message && <p className="secondary" role="status">{message}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
    </section>
  );
}
