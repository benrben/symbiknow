import { Crosshair, FolderTree, Library, NotebookPen, Search, History, Upload } from "lucide-react";
import { useT, type WordKey } from "../../shared/words";
import type { BrainView } from "./types";
import "./brain.css";

const SECTIONS: { view: BrainView; label: WordKey; icon: typeof Library }[] = [
  { view: "library", label: "nav.library", icon: Library },
  { view: "search", label: "nav.search", icon: Search },
  { view: "focus", label: "nav.focus", icon: Crosshair },
  { view: "changes", label: "nav.changes", icon: History },
  { view: "freshness", label: "nav.freshness", icon: NotebookPen },
  { view: "organization", label: "nav.organization", icon: FolderTree },
  { view: "transfers", label: "nav.transfers", icon: Upload },
];

/** The screens of the brain, as tabs under the search bar. */
export default function SectionNav({ view, onChange, badge }: { view: BrainView; onChange: (view: BrainView) => void; badge?: Partial<Record<BrainView, number>> }) {
  const t = useT();
  return (
    <nav className="brain-nav" aria-label={t("nav.label")}>
      {SECTIONS.map(({ view: v, label, icon: Icon }) => (
        <button key={v} type="button" aria-current={view === v ? "page" : undefined} onClick={() => onChange(v)}>
          <Icon size={15} aria-hidden="true" />
          <span>{t(label)}</span>
          {!!badge?.[v] && <span className="status-pill">{badge[v]}</span>}
        </button>
      ))}
    </nav>
  );
}
