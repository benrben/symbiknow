import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { NotebookPen, X } from "lucide-react";
import {
  fetchNotes,
  useDataRevision,
  type Doc,
  type LineNote,
} from "../../shared/api/client";
import "./notes.css";
import { useT } from "../../shared/words";
import { usePortalContainer } from "../../shared/root";

const LIMIT = 200;

/** Every open note in the library, grouped by file. Each note opens its file in the reader. */
export default function LibraryNotes({ onOpen }: { onOpen: (doc: Doc) => void }) {
  const t = useT();
  const portalContainer = usePortalContainer();
  const revision = useDataRevision();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<LineNote[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetchNotes(undefined, "open", controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setNotes(page.notes ?? []);
        setReady(true);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError((e as Error).message);
      });
    return () => controller.abort();
  }, [revision, again, open]);

  const groups = new Map<string, LineNote[]>();
  for (const n of notes) groups.set(n.document_id, [...(groups.get(n.document_id) || []), n]);
  const count = notes.length >= LIMIT ? `${LIMIT}+` : String(notes.length);
  // The notes list carries each file's current name and type.
  const docOf = (n: LineNote): Doc => ({
    document_id: n.document_id,
    version: n.version,
    filename: n.filename || t("libraryNotes.file"),
    mime_type: n.mime_type || "text/plain",
  });
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="notes-trigger" title={t("libraryNotes.linesThatSomeoneShouldCheck")}>
          <NotebookPen size={16} aria-hidden="true" />
          {t("libraryNotes.notes")}{ready && notes.length > 0 && (
            <span className="status-pill" aria-label={t("libraryNotes.openNotesCount", { count })}>
              {count}
            </span>
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal container={portalContainer}>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="reset-dialog notes-dialog">
          <div className="search-options-heading">
            <div>
              <Dialog.Title>{t("libraryNotes.notes")}</Dialog.Title>
              <Dialog.Description>
                {t("libraryNotes.linesInYourFilesThat")}</Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon" aria-label={t("libraryNotes.closeNotes")}>
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          {error && (
            <p className="notice error" role="alert">
              {error}{" "}
              <button type="button" onClick={() => setAgain((n) => n + 1)}>
                {t("libraryNotes.retry")}</button>
            </p>
          )}
          {!error && ready && !notes.length && (
            <p className="secondary">
              {t("libraryNotes.noOpenNotesANote")}</p>
          )}
          {[...groups].map(([id, list]) => {
            const doc = docOf(list[0]);
            return (
              <section className="note-group" key={id} aria-label={doc.filename}>
                <h3>{doc.filename}</h3>
                <ul>
                  {list.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        className="note-open"
                        onClick={() => {
                          setOpen(false);
                          onOpen({ ...doc, version: n.version });
                        }}
                      >
                        <small>{t("libraryNotes.line")}{" "}{n.line_number}</small>
                        <span>{n.message}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
