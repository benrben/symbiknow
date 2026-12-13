import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { folderCounts, moveDocuments, relocateFolder, type Doc } from "../../../shared/api/client";
import "./organization.css";
import { useT } from "../../../shared/words";
import { usePortalContainer } from "../../../shared/root";
import { usePathLabels } from "../../../shared/host";
export type OrganizationTarget =
  | { action: "rename" | "move"; folder: string }
  | { action: "move-files"; docs: Doc[] };
export default function OrganizationDialog(p: {
  target?: OrganizationTarget;
  folders: Record<string, number>;
  onClose: () => void;
  onDone: (result: {
    paths?: { from: string; to: string };
    folder: string;
  }) => Promise<void>;
}) {
  const t = useT();
  const paths = usePathLabels();
  const portalContainer = usePortalContainer();
  const [value, setValue] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setError("");
    setValue(
      p.target?.action === "rename"
        ? p.target.folder.split(" / ").at(-1)!
        : "",
    );
  }, [p.target]);
  const rename = p.target?.action === "rename";
  return (
    <Dialog.Root
      open={!!p.target}
      onOpenChange={(open) => {
        if (!open && !busy) p.onClose();
      }}
    >
      <Dialog.Portal container={portalContainer}>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="reset-dialog organization-dialog"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            input.current?.focus();
          }}
        >
          <Dialog.Title>
            {rename ? t("organizationDialog.renameFolder") : t("organizationDialog.moveToFolder")}
          </Dialog.Title>
          <Dialog.Description>
            {t("organizationDialog.logicalFoldersOnlyOriginalFiles")}</Dialog.Description>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!p.target) return;
              setBusy(true);
              setError("");
              try {
                const t = p.target;
                const dest = value.split("/").map((part) => part.trim()).filter(Boolean).join(" / ");
                if (t.action === "move-files") {
                  await moveDocuments(t.docs, () => dest);
                  await p.onDone({ folder: dest });
                } else {
                  // A rename keeps the folder's parent; a move puts the folder under the destination.
                  const last = t.folder.split(" / ").at(-1)!;
                  const parent = t.folder.split(" / ").slice(0, -1).join(" / ");
                  const to = t.action === "rename"
                    ? (parent ? parent + " / " : "") + dest
                    : (dest ? dest + " / " : "") + last;
                  await relocateFolder(t.folder, to);
                  await p.onDone({ paths: { from: t.folder, to }, folder: to });
                }
                p.onClose();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="destination-label">
              {rename ? t("organizationDialog.name") : t("organizationDialog.existingFolderOrNewPath")}
              <input
                ref={input}
                aria-label={rename ? t("organizationDialog.folderName") : t("organizationDialog.destinationFolder")}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                list={rename ? undefined : "folder-destinations"}
                placeholder={
                  p.target?.action === "move-files"
                    ? t("organizationDialog.emptyForUnfiled")
                    : t("organizationDialog.emptyForLibraryRoot")
                }
              />
            </label>
            <datalist id="folder-destinations">
              {Object.keys(folderCounts(p.folders))
                .filter(Boolean)
                .map((f) => (
                  <option key={f} value={f} label={paths.label(f) !== f ? paths.label(f) : undefined} />
                ))}
            </datalist>
            {p.target && p.target.action !== "move-files" && paths.label(p.target.folder) !== p.target.folder && (
              <p className="secondary">{t("organizationDialog.editing", { name: paths.label(p.target.folder) })}</p>
            )}
            {!rename && (
              <p className="secondary">{t("organizationDialog.separateFolderLevelsWith")}</p>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <button type="button" disabled={busy} onClick={p.onClose}>
                {t("organizationDialog.cancel")}</button>
              <button
                className="primary"
                disabled={busy || (rename && !value.trim())}
              >
                {busy ? t("organizationDialog.saving") : rename ? t("organizationDialog.rename") : t("organizationDialog.move")}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
