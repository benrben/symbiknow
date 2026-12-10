import { usePathLabels } from "../../../shared/host";
import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { Doc } from "../../../shared/api/client";
import { useT } from "../../../shared/words";
import { usePortalContainer } from "../../../shared/root";

export type DeleteTarget =
  | { kind: "document"; doc: Doc }
  | { kind: "folder"; folder: string; count: number };
export default function DeleteDialog({
  target,
  onClose,
  onDelete,
}: {
  target?: DeleteTarget;
  onClose: () => void;
  onDelete: (target: DeleteTarget) => Promise<void>;
}) {
  const t = useT();
  const paths = usePathLabels();
  const portalContainer = usePortalContainer();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => setError(""), [target]);
  const name =
    target?.kind === "document" ? target.doc.filename : target ? paths.label(target.folder) : undefined;
  return (
    <Dialog.Root
      open={!!target}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal container={portalContainer}>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="reset-dialog"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            cancel.current?.focus();
          }}
        >
          <Dialog.Title>
            {target?.kind === "document"
              ? t("deleteDialog.deleteDocument")
              : t("deleteDialog.removeFolder")}
          </Dialog.Title>
          <Dialog.Description>
            {target?.kind === "document"
              ? t("deleteDialog.confirmDocument", { name: name ?? "" })
              : t("deleteDialog.confirmFolder", { name: name ?? "", count: target?.count || 0 })}
          </Dialog.Description>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button ref={cancel} disabled={busy} onClick={onClose}>
              {t("deleteDialog.cancel")}</button>
            <button
              className="danger-button"
              disabled={busy}
              onClick={async () => {
                if (!target) return;
                setBusy(true);
                setError("");
                try {
                  await onDelete(target);
                  onClose();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy
                ? t("deleteDialog.deleting")
                : target?.kind === "document"
                  ? t("deleteDialog.deleteDocument2")
                  : t("deleteDialog.removeFolder2")}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
