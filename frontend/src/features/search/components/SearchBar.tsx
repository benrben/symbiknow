import {
  Search,
  X,
  SlidersHorizontal,
  Upload,
  Sparkles,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState, type RefObject, type ReactNode } from "react";
import { folderCounts } from "../../../shared/api/client";
import { useT } from "../../../shared/words";
import { usePortalContainer } from "../../../shared/root";
import { usePathLabels } from "../../../shared/host";
export type Mode = "semantic" | "grep";
type SearchStyle = Mode | "exact";
export default function SearchBar(p: {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQuery: (q: string) => void;
  onSubmit: (query: string) => void;
  onClear: () => void;
  mode: Mode;
  onMode: (m: Mode) => void;
  evaluate: boolean;
  onEvaluate: (v: boolean) => void;
  folder?: string;
  onFolder: (f?: string) => void;
  folders: Record<string, number>;
  group?: string;
  onGroup: (g?: string) => void;
  groups: string[];
  add: () => void;
  submitted: boolean;
  actions: ReactNode;
}) {
  const t = useT();
  const paths_ = usePathLabels();
  const portalContainer = usePortalContainer();
  const [folderQuery, setFolderQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchStyle, setSearchStyle] = useState<SearchStyle>(p.mode);
  const [matchCase, setMatchCase] = useState(true);
  const [wholeWord, setWholeWord] = useState(false);
  useEffect(() => {
    setSearchStyle((current) => p.mode === "semantic"
      ? "semantic"
      : current === "semantic" ? "grep" : current);
  }, [p.mode]);
  const paths = Object.keys(folderCounts(p.folders))
    .filter((f) => !!f && (f + " " + paths_.label(f)).toLowerCase().includes(folderQuery.toLowerCase()))
    .sort();
  const filterCount = Number(p.folder !== undefined) + Number(!!p.group);
  return (
    <>
      <header className="topbar">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const rawQuery = p.query.trim();
            if (searchStyle === "exact" && rawQuery) {
              const flags = `${matchCase ? "" : "i"}${wholeWord ? "w" : ""}`;
              const escaped = rawQuery.replace(/'/g, "'\\''");
              p.onSubmit(`grep -F${flags} -e '${escaped}'`);
            } else {
              p.onSubmit(rawQuery);
            }
          }}
        >
          <div className="search-ask-switch" role="group" aria-label={t("searchBar.searchOrAsk")}>
            <button type="button" aria-pressed={!p.evaluate} onClick={() => p.onEvaluate(false)}><Search size={14}/>{t("searchBar.search")}</button>
            <button type="button" aria-pressed={p.evaluate} onClick={() => p.onEvaluate(true)}><Sparkles size={14}/>{t("searchBar.ask")}</button>
          </div>
          <input
            ref={p.inputRef}
            aria-label={t("searchBar.searchYourKnowledge")}
            placeholder={p.evaluate ? t("searchBar.askAQuestionAboutYour") : searchStyle === "exact" ? t("searchBar.searchExactText") : p.mode === "grep" ? t("searchBar.grepInYourPattern") : p.folder ? t("searchBar.searchIn", { folder: paths_.name(p.folder) }) : t("searchBar.findAnIdeaAFile")}
            value={p.query}
            onChange={(e) => p.onQuery(e.target.value)}
          />
          {p.query || p.submitted ? (
            <button
              type="button"
              title={t("searchBar.clearSearch")}
              aria-label={t("searchBar.clearSearch")}
              className="icon"
              onClick={p.onClear}
            >
              <X size={16} />
            </button>
          ) : (
            <kbd>{t("searchBar.k")}</kbd>
          )}
          <button className="search-submit" type="submit" aria-label={p.evaluate ? t("searchBar.ask") : t("searchBar.runSearch")}>↵</button>
        </form>
        {!p.evaluate ? <select className="search-method-select" aria-label={t("searchBar.searchMode")} title={t("searchBar.searchMode")} value={searchStyle} onChange={e => {
          const next = e.target.value as SearchStyle;
          setSearchStyle(next);
          p.onMode(next === "semantic" ? "semantic" : "grep");
        }}><option value="semantic">{t("searchBar.semantic")}</option><option value="exact">{t("searchBar.exactText")}</option><option value="grep">{t("searchBar.advancedGrep")}</option></select>
          : <span className="ask-method" role="status" title={t("searchBar.askFindsTheBestPassages")}>{t("searchBar.semanticLocalCheck")}</span>}
        {!p.evaluate && searchStyle === "exact" && <div className="exact-search-options" role="group" aria-label={t("searchBar.exactTextOptions")}>
          <label><input type="checkbox" checked={matchCase} onChange={e => setMatchCase(e.target.checked)} /> {t("searchBar.matchCase")}</label>
          <label><input type="checkbox" checked={wholeWord} onChange={e => setWholeWord(e.target.checked)} /> {t("searchBar.wholeWord")}</label>
        </div>}
        <Dialog.Root open={filtersOpen} onOpenChange={setFiltersOpen}>
          <Dialog.Trigger asChild>
            <button
              className="filters-button"
              aria-label={filterCount ? t("searchBar.scopeAndFiltersCount", { count: filterCount }) : t("searchBar.scopeAndFilters")}
            >
              <SlidersHorizontal size={16} />
              <span className="filters-label">{t("searchBar.filters")}</span>
              {filterCount > 0 && (
                <span className="filter-count"> {filterCount}</span>
              )}
            </button>
          </Dialog.Trigger>
          <Dialog.Portal container={portalContainer}>
            <Dialog.Overlay className="overlay" />
            <Dialog.Content className="reset-dialog search-options-dialog">
              <div className="search-options-heading">
                <div>
                  <Dialog.Title>{t("searchBar.searchFilters")}</Dialog.Title>
                  <Dialog.Description>
                    {t("searchBar.chooseWhereToSearchAnd")}</Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button className="icon" aria-label={t("searchBar.closeSearchFilters")}>
                    <X size={18} />
                  </button>
                </Dialog.Close>
              </div>
              <label className="field-label" htmlFor="find-folder">
                {t("searchBar.folder")}</label>
              <input
                id="find-folder"
                className="folder-picker-search"
                placeholder={t("searchBar.findFolder")}
                value={folderQuery}
                onChange={(e) => setFolderQuery(e.target.value)}
              />
              <div
                className="folder-options"
                role="group"
                aria-label={t("searchBar.searchFolder")}
              >
                <button
                  aria-pressed={p.folder === undefined}
                  onClick={() => p.onFolder(undefined)}
                >
                  {t("searchBar.allFiles")}</button>
                <button
                  aria-pressed={p.folder === ""}
                  onClick={() => p.onFolder("")}
                >
                  {t("searchBar.unfiled")}</button>
                {paths.map((f) => (
                  <button
                    key={f}
                    title={paths_.label(f)}
                    aria-label={paths_.label(f)}
                    aria-pressed={p.folder === f}
                    onClick={() => p.onFolder(f)}
                    style={{
                      paddingLeft: 12 + (f.split(" / ").length - 1) * 14,
                    }}
                  >
                    {paths_.name(f)}
                  </button>
                ))}
                {folderQuery && !paths.length && (
                  <p className="secondary">{t("searchBar.noMatchingFolders")}</p>
                )}
              </div>
              <label className="field-label" htmlFor="search-group">
                {t("searchBar.topicGroup")}</label>
              <select
                id="search-group"
                aria-label={t("searchBar.topicGroup")}
                value={p.group || ""}
                onChange={(e) => p.onGroup(e.target.value || undefined)}
              >
                <option value="">{t("searchBar.allGroups")}</option>
                {p.groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <p className="field-help">
                {t("searchBar.topicsDescribeSubjectsAcrossFolders")}</p>
              <p className="field-help">{t("searchBar.searchFindsPassagesByMeaning")}</p>
              <div className="search-options-footer">
                <button
                  onClick={() => {
                    p.onFolder(undefined);
                    p.onGroup(undefined);
                    setFolderQuery("");
                  }}
                >
                  {t("searchBar.clearFilters")}</button>
                <Dialog.Close asChild>
                  <button className="primary">{t("searchBar.done")}</button>
                </Dialog.Close>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <button className="import-button primary" aria-label={t("searchBar.import")} title={t("searchBar.importFiles")} onClick={p.add}>
          <Upload size={16} />
          <span className="import-label">{t("searchBar.import")}</span>
        </button>
        {p.actions}
      </header>
      {(p.evaluate || searchStyle === "grep") && <div className="tool-explanation" role="note"><span>{p.evaluate
        ? t("searchBar.askReadsTheBestMatching")
        : t("searchBar.advancedGrepSearchesExtractedText")}</span></div>}
      {(p.folder !== undefined || p.group) && (
        <div className="scope-chips" aria-label={t("searchBar.currentSearchScope")}>
          {p.folder !== undefined && (
            <button
              title={p.folder ? paths_.label(p.folder) : t("searchBar.unfiled")}
              onClick={() => p.onFolder(undefined)}
              aria-label={t("searchBar.clearFolderScope", { folder: p.folder ? paths_.label(p.folder) : t("searchBar.unfiled") })}
            >
              <span>{p.folder ? paths_.label(p.folder) : t("searchBar.unfiled")}</span>
              <X size={13} />
            </button>
          )}
          {p.group && (
            <button
              title={p.group}
              onClick={() => p.onGroup(undefined)}
              aria-label={t("searchBar.clearGroupFilter", { group: p.group })}
            >
              <span>{t("searchBar.group")}{" "}{p.group}</span>
              <X size={13} />
            </button>
          )}
        </div>
      )}
    </>
  );
}
