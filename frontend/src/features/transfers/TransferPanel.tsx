import { useId, useState } from "react";
import { Upload } from "lucide-react";
import { MAX_DESCRIPTION, type UploadWarning } from "../../shared/api/client";
import { NEEDS_DESCRIPTION, type Transfer } from "./useTransfers";
import "./transfers.css";
import { useT } from "../../shared/words";

/** Search reads text only, so an image uploads together with what it shows and what it is for. */
function DescribeImage({ item, describe }: { item: Transfer; describe: (item: Transfer, text: string) => void }) {
  const t = useT();
  const [text, setText] = useState("");
  const id = useId();
  return <form className="transfer-describe" onSubmit={event => { event.preventDefault(); describe(item, text); }}>
    <label htmlFor={id}>{t("transferPanel.whatDoesThisImageShow")}</label>
    <textarea id={id} value={text} maxLength={MAX_DESCRIPTION} rows={2} required
      placeholder={t("transferPanel.forExampleWhiteboardPhotoOf")}
      onChange={event => setText(event.target.value)} />
    <button type="submit" disabled={!text.trim()}>{t("transferPanel.uploadWithDescription")}</button>
  </form>;
}

export function ImportFormats({ maxFileBytes }: { maxFileBytes: number }) {
  const t = useT();
  return <details className="import-formats">
    <summary>{t("transferPanel.importFormats")}<span className="import-formats-detail"> · {t("transferPanel.searchableOrStoredOnly")}</span></summary>
    <div className="import-formats-body">
    <p>{t("transferPanel.searchableAfterIndexingTxtPython")}</p>
    <p>{t("transferPanel.storedOnlyPowerpointOlderOffice")}</p>
    <p>{t("transferPanel.imagesPngJpegWebpGif")}</p>
    <p>{t("transferPanel.upTo")}{" "}{Math.round(maxFileBytes / 1048576)} {t("transferPanel.mibPerFileImportCreates")}</p>
    </div>
  </details>;
}

export default function TransferPanel({ transfers, retry, describe, dismiss, openExisting, updateExisting }: {
  transfers: Transfer[];
  retry: (item: Transfer) => void;
  describe: (item: Transfer, text: string) => void;
  dismiss: (id: string) => void;
  openExisting: (item: Transfer, warning: UploadWarning) => Promise<void>;
  updateExisting: (item: Transfer, warning: UploadWarning) => Promise<void>;
}) {
  const t = useT();
  const stateText = (state: string) => state === "Queued" ? t("transferPanel.queued")
    : state === "Failed" ? t("transferPanel.failed")
    : state === NEEDS_DESCRIPTION ? t("transferPanel.needsDescription") : state;
  if (!transfers.length) return null;
  return <section className="transfers" aria-label={t("transferPanel.fileImports")} aria-live="polite">
    {transfers.map(item => {
      const active = ["Uploading", "Queued"].includes(item.state);
      return <div className="transfer-receipt" key={item.id}>
        <div className="transfer-summary">
          <Upload size={14} aria-hidden="true" />
          <strong title={item.file.name}>{item.file.name}</strong>
          <span>{item.state === "Uploading"
            ? t("transferPanel.uploadingProgress", { percent: item.percent, sent: Math.round(item.file.size * item.percent / 100).toLocaleString(), total: item.file.size.toLocaleString() })
            : stateText(item.state)}</span>
          {active && <progress aria-label={t("transferPanel.importProgressFor", { name: item.file.name })} max={100} value={item.percent} />}
          {item.error && <><span className="error">{item.error}</span><button onClick={() => retry(item)}>{t("transferPanel.retry")}</button></>}
          {!active && <button disabled={item.actionBusy} onClick={() => dismiss(item.id)}>{t("transferPanel.dismiss")}</button>}
        </div>
        {item.document?.warnings?.length ? <div className="transfer-warnings">
          <p>{t("transferPanel.aNewCopyWasSaved")}</p>
          {item.document.warnings.map(warning => <div className="transfer-warning" key={`${warning.document_id}:${warning.version}`}>
            <span>{warning.filename} · {warning.version} · {warning.reason}</span>
            <code>{warning.document_id}</code>
            <button disabled={item.actionBusy} onClick={() => void openExisting(item, warning)}>{t("transferPanel.openExisting")}</button>
            <button disabled={item.actionBusy} onClick={() => void updateExisting(item, warning)}>{t("transferPanel.updateVersion")}</button>
          </div>)}
          <p>{t("transferPanel.updateVersionAddsTheseBytes")}</p>
        </div> : null}
        {item.state === NEEDS_DESCRIPTION && <DescribeImage item={item} describe={describe} />}
        {item.actionError && <p className="error">{item.actionError}</p>}
      </div>;
    })}
  </section>;
}
