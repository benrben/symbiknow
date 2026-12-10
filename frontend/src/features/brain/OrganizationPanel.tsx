import { useId } from "react";
import { FolderTree, FolderInput, Pencil, Trash2, ArrowRight } from "lucide-react";
import { folderCounts } from "../../shared/api/client";
import { useT } from "../../shared/words";
import { usePathLabels } from "../../shared/host";
import "./brain.css";

/** Organization: every folder with its file count, and the moves, renames and removals a person can make. */
export default function OrganizationPanel(p: {
  folders: Record<string, number>;
  total: number;
  onEdit: (action: "rename-folder" | "move-folder", folder: string) => void;
  onDelete: (folder: string, count: number) => void;
  onShow: (folder?: string) => void;
}) {
  const t = useT();
  const id = useId();
  const paths_ = usePathLabels();
  const counts = folderCounts(p.folders);
  const paths = Object.keys(counts).sort((a, b) => a.localeCompare(b));
  const unfiled = counts[""] || 0;
  return (
    <section className="brain-panel organization-panel" aria-labelledby={id + "-title"}>
      <header className="brain-panel-heading">
        <FolderTree size={20} aria-hidden="true" />
        <div>
          <h2 id={id + "-title"}>{t("organization.title")}</h2>
          <p className="secondary">{t("organization.intro")}</p>
        </div>
      </header>
      <table className="brain-table">
        <caption className="sr-only">{t("organization.caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("organization.folder")}</th>
            <th scope="col">{t("organization.files")}</th>
            <th scope="col"><span className="sr-only">{t("organization.actions")}</span></th>
          </tr>
        </thead>
        <tbody>
          {paths.filter((path) => path !== "").map((path) => {
            const depth = path.split(" / ").length - 1;
            return (
              <tr key={path}>
                <th scope="row" style={{ paddingInlineStart: `calc(${depth} * var(--space-md))` }}>
                  <button type="button" className="link-button" onClick={() => p.onShow(path)} title={paths_.label(path)}>{paths_.name(path)}</button>
                </th>
                <td>{counts[path]}</td>
                <td>
                  <div className="brain-table-actions">
                  <button type="button" onClick={() => p.onEdit("rename-folder", path)} aria-label={t("organization.renameFolder", { name: paths_.label(path) })}><Pencil size={14} aria-hidden="true" /> {t("organization.rename")}</button>
                  <button type="button" onClick={() => p.onEdit("move-folder", path)} aria-label={t("organization.moveFolder", { name: paths_.label(path) })}><FolderInput size={14} aria-hidden="true" /> {t("organization.move")}</button>
                  <button type="button" className="menu-danger" onClick={() => p.onDelete(path, counts[path])} aria-label={t("organization.removeFolder", { name: paths_.label(path) })}><Trash2 size={14} aria-hidden="true" /> {t("organization.remove")}</button>
                  </div>
                </td>
              </tr>
            );
          })}
          <tr>
            <th scope="row"><button type="button" className="link-button" onClick={() => p.onShow("")}>{t("organization.unfiled")}</button></th>
            <td>{unfiled}</td>
            <td><span className="secondary">{t("organization.unfiledHint")}</span></td>
          </tr>
        </tbody>
      </table>
      {!paths.filter((path) => path !== "").length && <p className="secondary">{t("organization.noFolders")}</p>}
      <p className="secondary">
        {t("organization.totalFiles", { count: p.total })} <button type="button" className="link-button" onClick={() => p.onShow(undefined)}>{t("organization.showAll")} <ArrowRight size={13} aria-hidden="true" /></button>
      </p>
      <p className="secondary">{t("organization.historyHint")}</p>
    </section>
  );
}
