import { useEffect, useId, useState } from "react";
import {
  describeImage,
  invalidateResponses,
  MAX_DESCRIPTION,
  type Doc,
} from "../../../shared/api/client";
import { useT } from "../../../shared/words";

/** An image is searchable only through its description (search reads text only). Saving one makes a new version
 * with the same bytes, so the history shows every description the image had. */
export default function ImageDescription(p: {
  doc: Doc;
  current: boolean;
  onSaved: (version: string) => void;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(p.doc.description || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const id = useId();
  useEffect(() => {
    setEditing(false);
    setText(p.doc.description || "");
    setError("");
  }, [p.doc.document_id, p.doc.version, p.doc.description]);
  const open = editing || (p.current && !p.doc.description);

  async function save() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const saved = await describeImage(p.doc, text.trim());
      invalidateResponses();
      setEditing(false);
      p.onSaved(saved.version);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="image-description" aria-label={t("imageDescription.imageDescription")}>
      <h3>{t("imageDescription.description")}</h3>
      {p.doc.description ? (
        !editing && <p>{p.doc.description}</p>
      ) : (
        <p className="secondary">
          {p.current
            ? t("imageDescription.thisImageIsStoredBut")
            : t("imageDescription.thisVersionHasNoDescription")}
        </p>
      )}
      {open ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label htmlFor={id}>{t("imageDescription.whatDoesThisImageShow")}</label>
          <textarea
            id={id}
            rows={3}
            maxLength={MAX_DESCRIPTION}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          {error && <p role="alert">{t("imageDescription.couldNotSaveTheDescription")}{" "}{error}</p>}
          <div className="image-description-actions">
            <button type="submit" disabled={busy || !text.trim()}>
              {busy ? t("imageDescription.saving") : t("imageDescription.saveAsNewVersion")}
            </button>
            {editing && (
              <button type="button" onClick={() => setEditing(false)}>
                {t("imageDescription.cancel")}</button>
            )}
          </div>
        </form>
      ) : (
        p.current && (
          <button type="button" onClick={() => setEditing(true)}>
            {t("imageDescription.changeDescription")}</button>
        )
      )}
    </section>
  );
}
