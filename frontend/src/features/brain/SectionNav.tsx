import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, Crosshair, FolderTree, Library, NotebookPen, Search, History, Upload } from "lucide-react";
import { usePortalContainer } from "../../shared/root";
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
/** The simple layout keeps these in the bar; the rest sit under "More". Search is the box above, so it has no tab. */
export const SIMPLE_MAIN: readonly BrainView[] = ["library", "organization"];
export const SIMPLE_MORE: readonly BrainView[] = ["focus", "changes", "freshness", "transfers"];

/** The screens of the brain, as tabs under the search bar. `simple` keeps the common ones and puts the rest under "More". */
export default function SectionNav({ view, onChange, badge, simple }: { view: BrainView; onChange: (view: BrainView) => void; badge?: Partial<Record<BrainView, number>>; simple?: boolean }) {
  const t = useT();
  const portal = usePortalContainer();
  const shown = simple ? SECTIONS.filter((s) => SIMPLE_MAIN.includes(s.view)) : SECTIONS;
  const more = simple ? SECTIONS.filter((s) => SIMPLE_MORE.includes(s.view)) : [];
  const inMore = more.some((s) => s.view === view);
  return (
    <nav className="brain-nav" aria-label={t("nav.label")}>
      {shown.map(({ view: v, label, icon: Icon }) => (
        <button key={v} type="button" aria-current={view === v || (simple && v === "library" && view === "search") ? "page" : undefined} onClick={() => onChange(v)}>
          <Icon size={15} aria-hidden="true" />
          <span>{t(label)}</span>
          {!!badge?.[v] && <span className="status-pill">{badge[v]}</span>}
        </button>
      ))}
      {!!more.length && (
        <Menu.Root>
          <Menu.Trigger asChild>
            <button type="button" aria-current={inMore ? "page" : undefined} aria-label={t("nav.moreLabel")} title={t("nav.moreLabel")}>
              <span>{inMore ? t(more.find((s) => s.view === view)!.label) : t("nav.more")}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </button>
          </Menu.Trigger>
          <Menu.Portal container={portal}>
            <Menu.Content className="menu" align="start">
              {more.map(({ view: v, label, icon: Icon }) => (
                <Menu.Item key={v} onSelect={() => onChange(v)} aria-current={view === v ? "page" : undefined}>
                  <Icon size={14} aria-hidden="true" /> {t(label)}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      )}
    </nav>
  );
}
