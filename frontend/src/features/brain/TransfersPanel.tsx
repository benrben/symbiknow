import { useId, type ComponentProps } from "react";
import { Upload } from "lucide-react";
import { useT } from "../../shared/words";
import TransferPanel, { ImportFormats } from "../transfers/TransferPanel";
import "./brain.css";

/** Transfers: bring files in, with the progress and the outcome of each. */
export default function TransfersPanel(p: {
  onPick: () => void;
  maxFileBytes: number;
  transfers: ComponentProps<typeof TransferPanel>;
}) {
  const t = useT();
  const id = useId();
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
    </section>
  );
}
