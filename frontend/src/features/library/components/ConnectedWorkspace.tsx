import { ArrowUpRight, Folder, Network } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { title, kind, type Doc } from "../../../shared/api/client";
import ContentCard from "./ContentCard";
import { useT, kindWord } from "../../../shared/words";
import { usePathLabels } from "../../../shared/host";

export function ConnectedWorkspace(p: {
  featured?: Doc; folders: [string, number][]; files: ReactNode;
  onOpen: (doc: Doc) => void; onFolder: (folder: string) => void;
  onMap?: () => void; selected?: Doc; group?: string;
  // The page heading's place for folder chips; inline when absent.
  spacesSlot?: HTMLElement | null;
}) {
  const t = useT();
  const paths = usePathLabels();
  const [previewExpanded, setPreviewExpanded] = useState(false);
  useEffect(() => setPreviewExpanded(false), [p.featured?.document_id, p.featured?.version]);
  const spaces = !!p.folders.length && <section className="space-section" aria-label={t("connectedWorkspace.foldersInThisSpace")}>
      <div className="section-caption"><h2>{t("connectedWorkspace.yourSpaces")}</h2><span>{t("connectedWorkspace.foldersThatKeepThingsTogether")}</span></div>
      <div className="space-shelves">{p.folders.map(([path, count]) =>
        <button key={path} className="space-tile" onClick={() => p.onFolder(path)} title={paths.label(path)}>
          <Folder size={20} /><strong>{paths.name(path)}</strong><small>{t("connectedWorkspace.fileCount", { count })}</small><ArrowUpRight size={14} />
        </button>)}</div>
    </section>;
  return <div className="connected-workspace">
    {p.spacesSlot ? spaces && createPortal(spaces, p.spacesSlot) : spaces}
    <section className="working-files" aria-label={t("connectedWorkspace.filesInThisSpace")}>
      {/* The file list's caption carries the featured file, so they share one row. */}
      <div className="section-caption">
        <h2 title={`${t("connectedWorkspace.selectToExplore")} · ${t("connectedWorkspace.doubleClickToRead")}`}>{p.group ? t("connectedWorkspace.filesAbout", { group: p.group }) : t("connectedWorkspace.yourFiles")}</h2>
        {p.featured && <section className={`focus-document${previewExpanded ? " preview-expanded" : ""}`} aria-label={t("connectedWorkspace.featuredFile")}>
          <div className="focus-copy">
            <span className="focus-label">{p.selected ? t("connectedWorkspace.inFocus") : t("connectedWorkspace.fromYourLibrary")}</span>
            <h2>{title(p.featured)}</h2>
            <p className="focus-meta"><span>{p.featured.folder ? paths.label(p.featured.folder) : t("connectedWorkspace.unfiled")}</span> <span>{kindWord(t, kind(p.featured))}</span> <span>{p.featured.version}</span></p>
            <div className="focus-actions"><button className="primary" onClick={() => p.onOpen(p.featured!)}>{t("connectedWorkspace.openFile")}{" "}<ArrowUpRight size={15}/></button>{p.onMap && <button title={t("connectedWorkspace.openTheConnectionsMapAround")} onClick={p.onMap}><Network size={15} /> {t("connectedWorkspace.mapThisFile")}</button>}<button className="focus-preview-toggle" aria-expanded={previewExpanded} onClick={() => setPreviewExpanded(value => !value)}>{previewExpanded ? t("connectedWorkspace.hidePreview") : t("connectedWorkspace.showPreview")}</button></div>
          </div>
        </section>}
      </div>
      {p.featured && previewExpanded && <ContentCard key={p.featured.document_id + p.featured.version} doc={p.featured} />}
      {p.files}
    </section>
  </div>;
}
