import { sameValue } from "../shared/api/client";
import OrganizationPanel from "../features/brain/OrganizationPanel";
import TransfersPanel from "../features/brain/TransfersPanel";
import SectionNav from "../features/brain/SectionNav";
import type { BrainView } from "../features/brain/types";
import {
  useCallback,
  useEffect,
  useRef,
  useMemo,
  useState,
  lazy,
  Suspense,
  type CSSProperties,
} from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  MoreHorizontal,
  Upload,
  ChevronRight,
  Search,
  X,
  RefreshCw,
} from "lucide-react";
import {
  api,
  peekCachedLibrary,
  unfileFolder,
  folderCounts,
  type Doc,
  type Library,
  type SearchReply,
} from "../shared/api/client";
import {
  usePreference,
  reconcilePresentation,
  immediateFolders,
} from "../shared/presentation/format";
import Sidebar from "../features/library/components/Sidebar";
import SearchBar from "../features/search/components/SearchBar";
import { highlightPattern, searchBody, type SearchRequest } from "../features/search/request";
import FileList, { type SelectionEvent } from "../features/library/components/FileList";
const DocumentInspector = lazy(() => import("../features/reader/components/DocumentInspector"));
import { useTransfers } from "../features/transfers/useTransfers";
import TransferPanel from "../features/transfers/TransferPanel";
import { ConnectedWorkspace } from "../features/library/components/ConnectedWorkspace";
import ReaderNavigator from "../features/reader/components/ReaderNavigator";
import { emptySearchMessage, reconcileSearchMatches, sortSearchMatches } from "../features/search/presentation";
import DeleteDialog, { type DeleteTarget } from "../features/library/components/DeleteDialog";
import OrganizationDialog, {
  type OrganizationTarget,
} from "../features/organization/components/OrganizationDialog";
import { useT } from "../shared/words";
import { breadcrumbsFor, useHost, usePathLabels } from "../shared/host";
import RecentNotes from "../features/library/components/RecentNotes";
const empty: Library = {
  documents: [],
  total: 0,
  has_more: false,
  folders: {},
  groups: [],
  processing: false,
  max_file_bytes: 268435456,
  max_chunk_bytes: 262144,
};
/** How many files the "recent" home lists. */
const RECENT_LIMIT = 60;
/** The brain answers a folder with every file in it and below it; the unfiled list, the order and the recent cut are made here. */
function arrange(r: Library, scope: { folder?: string; recent: boolean; sort: string; descending: boolean }): Library {
  let documents = r.documents;
  if (scope.folder === "") documents = documents.filter((d) => !d.folder);
  documents = scope.recent
    ? sortSearchMatches(documents, "date", true).slice(0, RECENT_LIMIT)
    : sortSearchMatches(documents, scope.sort, scope.descending);
  // The brain's folder counts leave out the files that sit in no folder: the unfiled count is the rest.
  const placed = Object.entries(r.folders).reduce((sum, [path, count]) => sum + (path ? count : 0), 0);
  const unfiled = (r.library_total ?? r.total) - placed;
  const folders = unfiled > 0 && !r.folders[""] ? { ...r.folders, "": unfiled } : r.folders;
  return { ...r, folders, documents, total: scope.recent ? r.total : documents.length, has_more: false };
}
export type ShellProps = {
  /** The root element of the brain UI: shortcuts and portals stay inside it. */
  root: HTMLElement | null;
  view: BrainView;
  onView: (view: BrainView) => void;
  /** Leave out this screen's own folder list (the host has its own sidebar). */
  hideSidebar?: boolean;
};
export default function BrainShell(props: ShellProps) {
  const t = useT();
  const paths = usePathLabels();
  const host = useHost();
  const simple = !!host.simpleView;
  const { root, view, onView, hideSidebar } = props;
  const [library, setLibrary] = useState<Library>(empty),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [folder, setFolder] = useState<string>(),
    [group, setGroup] = useState<string>(),
    [recent, setRecent] = useState(simple);
  // The simple home is "recent, no folder": follow the prop when a host turns it on or off later.
  const lastSimple = useRef(simple);
  useEffect(() => {
    if (lastSimple.current === simple) return;
    lastSimple.current = simple;
    setRecent(simple);
    setFolder(undefined);
  }, [simple]);
  const [scopeNotice, setScopeNotice] = useState("");
  const libraryAbort = useRef<AbortController | undefined>(undefined);
  const [layout, setLayout] = usePreference<"list" | "grid">(
    library.library_id,
    "fileLayout",
    "list",
    (v) => ["list", "grid"].includes(v),
  );
  const [sidebarWidth, setSidebarWidth] = usePreference(
    library.library_id,
    "sidebarWidth",
    224,
    (v) => Number.isFinite(v) && v >= 200 && v <= 320,
  );
  const [inspectorWidth, setInspectorWidth] = usePreference(
    library.library_id,
    "inspectorWidth",
    420,
    (v) => Number.isFinite(v) && v >= 340 && v <= 600,
  );
  const [density, setDensity] = usePreference<"compact" | "comfortable">(
    library.library_id,
    "density",
    "compact",
    (v) => ["compact", "comfortable"].includes(v),
  );
  const [readerExpanded, setReaderExpanded] = useState(false);
  const restoringReader = useRef(false);
  useEffect(() => {
    if (restoringReader.current) { restoringReader.current = false; return; }
    setReaderExpanded(false);
    setInspectorVisible(false);
  }, [folder, group, recent]);
  const [searchOrder, setSearchOrder] = useState({ field: "relevance", descending: false });
  const { field: searchSort, descending: searchDescending } = searchOrder;
  const [loadedScope, setLoadedScope] = useState("");
  const [sort, setSort] = useState("filename"),
    [descending, setDescending] = useState(false);
  const wantedScope = JSON.stringify([folder, group, recent, sort, descending]);
  const [query, setQuery] = useState(""),
    [request, setRequest] = useState<SearchRequest>(),
    [searchNonce, setSearchNonce] = useState(0);
  const submitted = request?.query ?? "";
  const [rawMatches, setMatches] = useState<Doc[]>([]),
    [searching, setSearching] = useState(false),
    [searchError, setSearchError] = useState(""),
    [searchMeta, setSearchMeta] = useState<Pick<SearchReply, "total_matches" | "truncated">>({ total_matches: 0, truncated: false });
  const [inspectorVisible, setInspectorVisible] = useState(false);
  const [selected, setSelected] = useState<Doc>(),
    [selectedIds, setSelectedIds] = useState<string[]>([]),
    [inspectorTab, setInspectorTab] = useState("preview"),
    [open, setOpen] = useState(false);
  const [evidenceNavigation, setEvidenceNavigation] = useState<{
    sequence: number;
    document_id: string;
    version: string;
    evidence_id?: string;
    agent?: boolean;
  }>();
  const [layoutRevision, setLayoutRevision] = useState(0),
    [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(),
    [organizationTarget, setOrganizationTarget] =
      useState<OrganizationTarget>();
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    fileInput = useRef<HTMLInputElement>(null),
    updateInput = useRef<HTMLInputElement>(null),
    updateDoc = useRef<Doc | undefined>(undefined),
    lastFocus = useRef<HTMLElement | null>(null),
    readerOrigin = useRef<HTMLElement | null>(null),
    previewOrigin = useRef<HTMLElement | null>(null),
    anchor = useRef<string>("");
  const main = useRef<HTMLElement>(null),
    scrolls = useRef(new Map<string, number>());
  const libraryGeneration = useRef(0),
    searchGeneration = useRef(0),
    searchAbort = useRef<AbortController | undefined>(undefined);
  const showSearch = !!submitted;
  const scopeLabel = [folder === "" ? t("shell.unfiled") : folder ? paths.label(folder) : t("shell.allFiles"), group && t("shell.topicGroup", { group })].filter(Boolean).join(" · ");
  const matches = useMemo(
    () =>
      reconcileSearchMatches(rawMatches, library.documents, loadedScope === wantedScope, folder, group),
    [
      rawMatches,
      loadedScope,
      wantedScope,
      library.documents,
      folder,
      group,
    ],
  );
  const emptySearch = emptySearchMessage();
  const highlight = useMemo(() => (request ? highlightPattern(request) : undefined), [request]);
  const searchIntent = JSON.stringify([request, folder, group, searchNonce]);
  const [resultIntent, setResultIntent] = useState("");
  const hasSearchResults = resultIntent === searchIntent;
  const activeSearch = useRef<
    | { intent: string; revision: string; controller: AbortController }
    | undefined
  >(undefined);
  const wantedSearch = useRef({ intent: "", revision: "" });
  const [searchCompletion, setSearchCompletion] = useState(0);
  const activeLibrary = useRef<
    { scope: string; generation: number } | undefined
  >(undefined);
  const visibleDocs = useMemo(() => {
    if (!showSearch || searchSort === "relevance")
      return showSearch ? matches : library.documents;
    return sortSearchMatches(matches, searchSort, searchDescending);
  }, [showSearch, matches, library.documents, searchSort, searchDescending]);
  const restoringSearchOrder = useRef(false);
  useEffect(() => {
    if (restoringSearchOrder.current) { restoringSearchOrder.current = false; return; }
    setSearchOrder({ field: "relevance", descending: false });
  }, [submitted]);
  const libraryVersions = library.documents
    .map((d) => d.document_id + ":" + d.version)
    .join(",");
  const contextKey = `${folder ?? "*"}:${group || ""}:${recent}:${submitted}:${layout}`;
  const featured = useMemo(() => [...visibleDocs].sort((a, b) =>
    (b.created_at || "").localeCompare(a.created_at || "") || a.filename.localeCompare(b.filename))[0], [visibleDocs]);
  const focusDoc = selected || (!showSearch && loadedScope === wantedScope ? featured : undefined);
  const selection = visibleDocs.filter((d) =>
    selectedIds.includes(d.document_id),
  );
  function applyPresentationChange(r: Library) {
    if (reconcilePresentation(r)) setLayoutRevision((n) => n + 1);
  }
  const load = useCallback(
    async (quiet = false) => {
      const requestScope = JSON.stringify([
        folder,
        group,
        recent,
        sort,
        descending,
      ]);
      if (quiet && activeLibrary.current?.scope === requestScope) return;
      const generation = ++libraryGeneration.current;
      activeLibrary.current = { scope: requestScope, generation };
      libraryAbort.current?.abort();
      const controller = new AbortController();
      libraryAbort.current = controller;
      try {
        // The brain sends no pages: one answer holds every file of the scope. An empty folder means "everything" to it.
        const p = new URLSearchParams();
        if (folder) p.set("folder", folder);
        if (group) p.set("group", group);
        const action = p.size ? "library?" + p : "library";
        const scope = { folder, recent, sort, descending };
        const applyPage = (r: Library) => {
          r = arrange(r, scope);
          applyPresentationChange(r);
          setLibrary((old) => {
            const byId = new Map(old.documents.map((d) => [d.document_id, d]));
            const next = {
              ...r,
              documents: r.documents.map((d) => {
                  const existing = byId.get(d.document_id);
                  return existing && sameValue(existing, d) ? existing : d;
                }),
            };
            return sameValue(old, next) ? old : next;
          });
          setLoadedScope(requestScope);
          setError("");
        };
        const cached = !quiet && peekCachedLibrary(action);
        if (cached) { applyPage(cached); setLoading(false); }
        else if (!quiet) setLoading(true);
        const r = await api<Library>(action, undefined, controller.signal);
        if (generation !== libraryGeneration.current || controller.signal.aborted) return;
        applyPage(r);
        if (folder && !(folder in folderCounts(r.folders))) {
          const parts = folder.split(" / ");
          let next: string | undefined;
          while (parts.length > 1) {
            parts.pop();
            if (parts.join(" / ") in folderCounts(r.folders)) {
              next = parts.join(" / ");
              break;
            }
          }
          setScopeNotice(
            t("shell.folderGone", { folder: paths.label(folder ?? ""), next: next ? paths.label(next) : t("shell.allFiles") }),
          );
          setFolder(next);
          if (next === undefined && simple) setRecent(true);
        }
        if (group && !r.groups.includes(group)) setGroup(undefined);
      } catch (e) {
        if (generation === libraryGeneration.current && (e as Error).name !== "AbortError")
          setError((e as Error).message);
      } finally {
        if (generation === libraryGeneration.current) setLoading(false);
        if (activeLibrary.current?.generation === generation)
          activeLibrary.current = undefined;
      }
    },
    [folder, group, recent, sort, descending, simple],
  );
  useEffect(() => {
    void load();
    return () => libraryAbort.current?.abort();
  }, [folder, group, recent, sort, descending]);
  // Other people and agents write to the brain too: read the library again now and then, and when the tab comes back.
  // The brain has no cheap "what changed" call, and a read that finds nothing new changes nothing on screen.
  useEffect(() => {
    const poll = () => {
      if (!document.hidden) void load(true);
    };
    const interval = setInterval(poll, 5000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [load]);
  useEffect(() => {
    const revision = JSON.stringify([
      libraryVersions,
      library.organization_revision,
      library.index_revision,
    ]);
    wantedSearch.current = { intent: searchIntent, revision };
    if (!request || loadedScope !== wantedScope) {
      activeSearch.current?.controller.abort();
      activeSearch.current = undefined;
      ++searchGeneration.current;
      return;
    }
    // Publications queue one latest revision; they do not cancel useful work.
    if (activeSearch.current?.intent === searchIntent) return;
    activeSearch.current?.controller.abort();
    const c = new AbortController(),
      n = ++searchGeneration.current;
    const running = { intent: searchIntent, revision, controller: c };
    activeSearch.current = running;
    searchAbort.current = c;
    setSearching(true);
    setSearchError("");
    let succeeded = false;
    api<SearchReply>("search", searchBody(request, { folder, group }), c.signal)
      .then((r) => {
        if (n !== searchGeneration.current) return;
        succeeded = true;
        setMatches(r.matches);
        setSearchMeta({ total_matches: r.total_matches, truncated: r.truncated });
        setResultIntent(searchIntent);
        if (r.status === "indexing_disabled") setSearchError(t("shell.indexingDisabled"));
      })
      .catch((e) => {
        if (e.name !== "AbortError" && n === searchGeneration.current)
          setSearchError(e.message);
      })
      .finally(() => {
        if (n !== searchGeneration.current) return;
        activeSearch.current = undefined;
        setSearching(false);
        if (
          succeeded &&
          wantedSearch.current.intent === running.intent &&
          wantedSearch.current.revision !== running.revision
        )
          setSearchCompletion((value) => value + 1);
      });
  }, [
    searchIntent,
    request,
    folder,
    group,
    searchNonce,
    libraryVersions,
    library.organization_revision,
    library.index_revision,
    loadedScope,
    searchCompletion,
  ]);
  useEffect(
    () => () => {
      activeSearch.current?.controller.abort();
    },
    [],
  );
  useEffect(() => {
    // Scope/query changes invalidate selection only after the new visible set is available.
    if (loading || searching || open) return;
    const ids = new Set(visibleDocs.map((d) => d.document_id));
    setSelectedIds((old) => old.filter((id) => ids.has(id)));
    if (selected && !ids.has(selected.document_id)) setSelected(undefined);
  }, [
    folder,
    group,
    recent,
    submitted,
    libraryVersions,
    matches,
    loading,
    searching,
  ]);
  const select = useCallback(
    (d: Doc, e?: SelectionEvent) => {
      lastFocus.current = document.activeElement as HTMLElement;
      if (selected?.document_id !== d.document_id) setInspectorTab("preview");
      if (e?.shiftKey && anchor.current) {
        const first = visibleDocs.findIndex(
            (x) => x.document_id === anchor.current,
          ),
          last = visibleDocs.findIndex((x) => x.document_id === d.document_id);
        setSelectedIds(
          visibleDocs
            .slice(Math.min(first, last), Math.max(first, last) + 1)
            .map((x) => x.document_id),
        );
        setSelected(undefined);
      } else if (e?.metaKey || e?.ctrlKey) {
        setSelectedIds((old) =>
          old.includes(d.document_id)
            ? old.filter((id) => id !== d.document_id)
            : [...old, d.document_id],
        );
        setSelected(undefined);
        anchor.current = d.document_id;
      } else {
        setSelected((old) => (old?.document_id === d.document_id ? old : d));
        setSelectedIds([d.document_id]);
        anchor.current = d.document_id;
      }
    },
    [visibleDocs, selected?.document_id],
  );
  const openDoc = useCallback(
    (d: Doc, origin?: HTMLElement) => {
      if (!readerExpanded)
        readerOrigin.current =
          origin || (document.activeElement as HTMLElement);
      select(d);
      setInspectorVisible(true);
      setReaderExpanded(true);
    },
    [select, readerExpanded],
  );
  const evidenceDoc = useCallback(
    (d: Doc) => {
      select(d);
      setSelected(d);
      setInspectorTab("evidence");
      setEvidenceNavigation((old) => ({
        sequence: (old?.sequence || 0) + 1,
        document_id: d.document_id,
        version: d.version,
      }));
      setInspectorVisible(true);
    },
    [select],
  );
  const quickLookDoc = useCallback(
    (d: Doc) => {
      previewOrigin.current = document.activeElement as HTMLElement;
      select(d);
      setInspectorVisible(true);
      setOpen(true);
    },
    [select],
  );
  function closeInspector() {
    setInspectorVisible(false);
    setReaderExpanded(false);
    requestAnimationFrame(() => {
      const control = selected
        ? root?.querySelector<HTMLButtonElement>(
            `[data-document-id="${selected.document_id}"] .file-select`,
          )
        : undefined;
      (
        (readerOrigin.current?.isConnected
          ? readerOrigin.current
          : undefined) ||
        (lastFocus.current?.isConnected ? lastFocus.current : undefined) ||
        control ||
        (main.current ?? undefined)
      )?.focus();
      readerOrigin.current = null;
    });
  }
  function clear() {
    setInspectorVisible(false);
    setReaderExpanded(false);
    searchAbort.current?.abort();
    ++searchGeneration.current;
    setRequest(undefined);
    setQuery("");
    setMatches([]);
    setSearchError("");
    setSearching(false);
    setSelected(undefined);
    setSelectedIds([]);
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        (e.target as HTMLElement)?.closest('[role="dialog"],[role="menu"]')
      )
        return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
      }
      const typing = (e.target as HTMLElement)?.closest(
        "input,textarea,select,[contenteditable=true]",
      );
      if (
        e.key === "Escape" &&
        !organizationTarget &&
        !deleteTarget &&
        !open
      )
        closeInspector();
      if (
        !typing &&
        !open &&
        (e.target as HTMLElement)?.closest(".file-select") &&
        ["ArrowUp", "ArrowDown"].includes(e.key)
      ) {
        e.preventDefault();
        const index = visibleDocs.findIndex(
          (d) => d.document_id === selected?.document_id,
        );
        const next =
          visibleDocs[
            Math.max(
              0,
              Math.min(
                visibleDocs.length - 1,
                index + (e.key === "ArrowDown" ? 1 : -1),
              ),
            )
          ];
        if (next) {
          select(next);
          requestAnimationFrame(() =>
            root
              ?.querySelector<HTMLButtonElement>(
                `[data-document-id="${next.document_id}"] .file-select`,
              )
              ?.focus(),
          );
        }
      }
      if (
        !typing &&
        !open &&
        !organizationTarget &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "a"
      ) {
        e.preventDefault();
        setSelectedIds(visibleDocs.map((d) => d.document_id));
        setSelected(undefined);
      }
    };
    // Shortcuts live on this UI's own root: nothing is listened to on the host page.
    root?.addEventListener("keydown", handle);
    return () => root?.removeEventListener("keydown", handle);
  }, [
    root,
    selected,
    visibleDocs,
    open,
    organizationTarget,
    deleteTarget,
  ]);
  useEffect(() => {
    const node = main.current;
    if (!node) return;
    node.scrollTop = scrolls.current.get(contextKey) || 0;
  }, [contextKey]);
  const transfers = useTransfers({
    limits: library,
    onStored: async (doc, updating) => {
      await load(true);
      if (updating) {
        select(doc);
        // An explicit successful update opens the newly stored version.
        setSelected(doc);
      }
    },
    folder: () => folder,
  });
  const { addFiles } = transfers;
  function update(d: Doc) {
    updateDoc.current = d;
    updateInput.current?.click();
  }
  function resize(
    side: "sidebar" | "inspector",
    e: React.PointerEvent<HTMLDivElement>,
  ) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const start = e.clientX,
      width = side === "sidebar" ? sidebarWidth : inspectorWidth;
    const move = (event: PointerEvent) => {
      const next = Math.max(
        side === "sidebar" ? 200 : 340,
        Math.min(
          side === "sidebar" ? 320 : 600,
          width + (event.clientX - start) * (side === "sidebar" ? 1 : -1),
        ),
      );
      if (side === "sidebar") setSidebarWidth(next);
      else setInspectorWidth(next);
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
  }
  const states = library.processing_states || {};
  const status =
    loading && !library.library_id
      ? t("shell.connecting")
      : error
        ? t("shell.connectionLost")
        : states.failed || states.disabled
          ? t("shell.needAttention")
          : t("shell.yourLibrary");
  const scopedFolders = library.scoped_folders ?? library.folders;
  const childFolders = immediateFolders(scopedFolders, folder);
  const files = (
    <FileList
      docs={visibleDocs}
      selectedIds={selectedIds}
      onSelect={select}
      onOpen={openDoc}
      onEvidence={evidenceDoc}
      onQuickLook={quickLookDoc}
      search={showSearch}
      highlight={highlight}
      layout={layout}
      scope={folder}
      sort={showSearch ? searchSort : recent ? "date" : sort}
      descending={showSearch ? searchDescending : recent || descending}
      onSort={(s) => {
        if (showSearch) {
          setSearchOrder((old) => ({
            field: s,
            descending: old.field === s ? !old.descending : false,
          }));
          return;
        }
        if (recent) {
          setRecent(false);
          setSort(s);
          setDescending(false);
        } else if (sort === s) setDescending((v) => !v);
        else {
          setSort(s);
          setDescending(false);
        }
      }}
      onMove={(docs) =>
        setOrganizationTarget({ action: "move-files", docs })
      }
      onUpdate={update}
      onVersions={(d) => {
        select(d);
        setInspectorVisible(true);
        setInspectorTab("history");
      }}
      onDelete={(doc) => setDeleteTarget({ kind: "document", doc })}
    />
  );
  const browsing = view === "library" || view === "search";
  const breadcrumbs = breadcrumbsFor(host, folder ?? "");
  const simpleHome = simple && recent && folder === undefined && !showSearch && view === "library";
  const browseHeading = showSearch
    ? t("shell.searchResults")
    : recent
      ? t("shell.recent")
      : folder === ""
        ? t("shell.unfiled")
        : (folder ? paths.name(folder) : "") || t("shell.yourKnowledge");
  const browseSummary = showSearch
    ? searching || (!hasSearchResults && !searchError)
      ? hasSearchResults
        ? t("shell.matchesRefreshing", { count: matches.length, scope: scopeLabel })
        : t("shell.searchingIn", { scope: scopeLabel })
      : hasSearchResults
        ? t("shell.showingMatches", { count: matches.length, scope: scopeLabel })
          + (searchMeta.truncated ? " · " + t("shell.matchesTruncated") : "")
          + (searchSort !== "relevance" ? " · " + t("shell.sortedMatches") : "")
        : t("shell.searchUnavailableIn", { scope: scopeLabel })
    : t("shell.fileCount", { count: library.total })
      + (folder ? " · " + t("shell.subfolderCount", { count: childFolders.length }) : "")
      + (recent ? " · " + t("shell.latestActivity") : "");
  const portal = props.root ?? undefined;
  return (
    <div
      data-density={density}
      data-browsing={browsing ? "" : undefined}
      className={
        "app connected-app " +
        (showSearch ? "searching " : "") +
        (inspectorVisible && selected ? "reader-open " : "") +
        (readerExpanded ? "reader-expanded " : "")
      }
      style={
        {
          "--sidebar-width": sidebarWidth + "px",
          "--inspector-width": inspectorWidth + "px",
        } as CSSProperties
      }
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node))
          setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <a
        className="skip-content"
        tabIndex={0}
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          if (readerExpanded) root?.querySelector<HTMLElement>(".inspector")?.focus();
          else main.current?.focus();
        }}
      >
        {t("brainShell.skipToContent")}</a>
      {!hideSidebar && (
        <>
        <Sidebar
          key={library.library_id + ":" + layoutRevision}
          folders={library.folders}
          folder={folder}
          recent={recent}
          libraryId={library.library_id}
          total={
            library.library_total ??
            Object.values(library.folders).reduce((a, b) => a + b, 0)
          }
          status={status}
          quiet={status === t("shell.yourLibrary")}
          onDelete={(folder, count) =>
            setDeleteTarget({ kind: "folder", folder, count })
          }
          onEdit={(action, folder) => setOrganizationTarget({ action, folder })}
          onChoose={(f, r) => {
            setFolder(f);
            setRecent(!!r);
            onView("library");
          }}
        />
        <div
          className="pane-resizer sidebar-resizer"
          role="separator"
          aria-label={t("brainShell.resizeSidebar")}
          aria-orientation="vertical"
          aria-valuenow={sidebarWidth}
          aria-valuemin={200}
          aria-valuemax={320}
          tabIndex={0}
          onPointerDown={(e) => resize("sidebar", e)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              setSidebarWidth((w) =>
                Math.max(
                  200,
                  Math.min(320, w + (e.key === "ArrowRight" ? 10 : -10)),
                ),
              );
            }
          }}
        />
        </>
      )}
      <div className="workspace">
        <SectionNav view={view} onChange={onView} simple={simple} />
        <SearchBar
          inputRef={input}
          query={query}
          onQuery={setQuery}
          onSubmit={(next) => {
            if (next.query.trim()) {
              setRequest({ ...next, query: next.query.trim() });
              setSearchNonce((n) => n + 1);
              if (!browsing || view === "library") onView("search");
            } else clear();
          }}
          onClear={clear}
          folder={folder}
          onFolder={setFolder}
          folders={library.folders}
          group={group}
          onGroup={setGroup}
          groups={library.groups}
          add={() => fileInput.current?.click()}
          submitted={showSearch}
          actions={
            <Menu.Root>
              <Menu.Trigger asChild>
                <button
                  className="icon"
                  aria-label={t("brainShell.libraryActions")}
                  title={t("brainShell.libraryActions")}
                >
                  <MoreHorizontal size={19} />
                </button>
              </Menu.Trigger>
              <Menu.Portal container={portal}>
                <Menu.Content className="menu" align="end">
                  <Menu.Item onSelect={() => void load()}>
                    <RefreshCw size={14} aria-hidden="true" /> {t("brainShell.refreshLibrary")}</Menu.Item>
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
          }
        />
        {browsing && <TransferPanel {...transfers} />}
        <div
          className={
            "content " + (selected && inspectorVisible ? "has-inspector" : "")
          }
        >
          <main
            id="main-content"
            tabIndex={-1}
            ref={main}
            onScroll={(e) =>
              scrolls.current.set(contextKey, e.currentTarget.scrollTop)
            }
            className={showSearch ? "search-main" : "library-main"}
          >
            {error && (
              <div className="notice error" role="alert">
                {error}
                <button onClick={() => void load()}>{t("brainShell.retry")}</button>
              </div>
            )}
            {view === "organization" && (
              <OrganizationPanel
                folders={library.folders}
                total={library.library_total ?? library.total}
                onEdit={(action, f) => setOrganizationTarget({ action, folder: f })}
                onDelete={(f, count) => setDeleteTarget({ kind: "folder", folder: f, count })}
                onShow={(f) => { setFolder(f); setRecent(false); onView("library"); }}
              />
            )}
            {view === "transfers" && (
              <TransfersPanel
                onPick={() => fileInput.current?.click()}
                maxFileBytes={library.max_file_bytes}
                transfers={transfers}
              />
            )}
            {browsing && scopeNotice && (
              <div className="scope-notice" role="status">
                <span>{scopeNotice}</span>
                <button
                  className="icon"
                  aria-label={t("brainShell.dismissFolderNotice")}
                  onClick={() => setScopeNotice("")}
                >
                  <X size={14} />
                </button>
              </div>
            )}
            {browsing && <div className="content-heading">
              <div className="location-heading">
                {folder && (
                  <div className="breadcrumbs">
                    <button onClick={() => { setFolder(undefined); if (simple) setRecent(true); }}>
                      {t("brainShell.library")}</button>
                    {breadcrumbs.map((crumb) => (
                      <span key={crumb.path}>
                        <ChevronRight size={12} />
                        <button title={paths.label(crumb.path)} onClick={() => setFolder(crumb.path)}>
                          {crumb.name}
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <h1 title={folder ? paths.label(folder) : folder}>{browseHeading}</h1>
                <p className="secondary" role="status" aria-live="polite">
                  {browseSummary}
                </p>
                {showSearch && <div className="search-inventory-context">
                  <p className="secondary">{t("brainShell.currentSearchRequest")}{" "}<q>{submitted}</q></p>
                  {loadedScope === wantedScope && <p>
                    {t("shell.totalInScope", { total: library.total, scope: scopeLabel })}
                    {" "}<button className="link-button" onClick={clear}>{t("shell.showAllInScope", { total: library.total })}</button>
                  </p>}
                </div>}
              </div>
              {!simpleHome && <div className="heading-tools">
                <div className="library-actions">
                  <select aria-label={t("brainShell.fileLayout")} title={t("brainShell.fileLayout")} value={layout}
                    onChange={(event) => setLayout(event.target.value as "list" | "grid")}>
                    <option value="list">{t("brainShell.list")}</option>
                    <option value="grid">{t("brainShell.cards")}</option>
                  </select>
                  <select aria-label={t("brainShell.displayDensity")} title={t("brainShell.rowDensity")} value={density}
                    onChange={(event) => setDensity(event.target.value as "compact" | "comfortable")}>
                    <option value="compact">{t("brainShell.compact")}</option>
                    <option value="comfortable">{t("brainShell.comfortable")}</option>
                  </select>
                </div>
              </div>}
            </div>}
            {browsing && selection.length > 1 && (
              <div className="bulk-toolbar">
                <strong>{t("shell.selectedCount", { count: selection.length })}</strong>
                <span>{t("brainShell.loadedFilesOnly")}</span>
                <button
                  title={t("brainShell.moveSelectedFiles")}
                  onClick={() =>
                    setOrganizationTarget({
                      action: "move-files",
                      docs: selection,
                    })
                  }
                >
                  {t("brainShell.moveTo")}</button>
                <button onClick={() => setSelectedIds([])}>
                  {t("brainShell.clearSelection")}</button>
              </div>
            )}
            {browsing && (showSearch ? (
              <>
                <div className="search-method-note">
                  <strong>{request?.regex ? t("brainShell.searchPattern") : t("brainShell.searchGrep")}</strong>
                  <span>{t("brainShell.theseFilesContainMatchingExtracted")}</span>
                </div>
                {searchError && (
                  <p className="notice error" role="alert">
                    {searchError}
                    <button onClick={() => setSearchNonce((n) => n + 1)}>
                      {t("brainShell.retrySearch")}</button>
                  </p>
                )}
                {searching && (
                  <div
                    className={hasSearchResults ? "notice" : "loading"}
                    role="status"
                  >
                    {hasSearchResults
                      ? t("brainShell.refreshingSearchResults")
                      : t("brainShell.findingUsefulEvidence")}
                  </div>
                )}
                {(hasSearchResults || !searching) &&
                  (matches.length
                    ? files
                    : !searchError && (
                        <div className="empty">
                          <h2>{emptySearch.title}</h2>
                          <p>{emptySearch.body}</p>
                          <button onClick={clear}>{t("brainShell.backToBrowsing")}</button>
                          {(folder !== undefined || group) && (
                            <button
                              onClick={() => {
                                setFolder(undefined);
                                setGroup(undefined);
                              }}
                            >
                              {t("brainShell.clearScope")}</button>
                          )}
                        </div>
                      ))}
              </>
            ) : view === "search" ? (
              <div className="empty">
                <Search size={28} aria-hidden="true" />
                <h2>{t("brainShell.searchAndAsk")}</h2>
                <p>{t("brainShell.typeWhatYouAreLooking")}</p>
                <button onClick={() => input.current?.focus()}>{t("brainShell.startTyping")}</button>
              </div>
            ) : (
              <>
                {loadedScope !== wantedScope ||
                (loading && !library.documents.length) ? (
                  <div className="loading" role="status">
                    {error
                      ? t("brainShell.thisFolderCouldNotBe")
                      : t("brainShell.loadingYourLibrary")}
                  </div>
                ) : simpleHome && library.documents.length ? (
                  <RecentNotes docs={library.documents} selected={selected} onOpen={openDoc} />
                ) : library.documents.length ? (
                  <ConnectedWorkspace featured={focusDoc} selected={selected} folders={recent ? [] : childFolders}
                    files={files} group={group} onOpen={openDoc} onFolder={setFolder} />
                ) : (
                  <div className="empty">
                    <Upload size={28} />
                    <h2>
                      {group
                        ? t("brainShell.noFilesMatchTheseFilters")
                        : folder !== undefined
                          ? t("brainShell.thisFolderIsEmpty")
                          : t("brainShell.yourKnowledgeInOnePlace")}
                    </h2>
                    <p>
                      {group
                        ? t("brainShell.clearTheGroupFilterTo")
                        : t("brainShell.importDocumentsToKeepTheir")}
                    </p>
                    {group ? (
                      <button onClick={() => setGroup(undefined)}>
                        {t("brainShell.clearFilters")}</button>
                    ) : (
                      <button onClick={() => fileInput.current?.click()}>
                        {t("brainShell.importFiles")}</button>
                    )}
                  </div>
                )}
                {library.documents.length > 0 && (
                    <div className="browse-footer">
                      <span>
                        {t("shell.showingOf", { shown: library.documents.length, total: library.total })}
                      </span>
                    </div>
                  )}
              </>
            ))}
          </main>
          {selected && inspectorVisible && readerExpanded && (
            <ReaderNavigator
              doc={selected}
              docs={visibleDocs}
              search={showSearch}
              group={group}
              revision={JSON.stringify([
                library.organization_revision,
                library.index_revision,
                library.manual_revision,
              ])}
              onOpen={openDoc}
            />
          )}
          {selected && (
            <>
              {inspectorVisible && (
                <div
                  className="pane-resizer inspector-resizer"
                  role="separator"
                  aria-label={t("brainShell.resizeInspector")}
                  aria-orientation="vertical"
                  aria-valuenow={inspectorWidth}
                  aria-valuemin={340}
                  aria-valuemax={600}
                  tabIndex={0}
                  onPointerDown={(e) => resize("inspector", e)}
                  onKeyDown={(e) => {
                    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                      e.preventDefault();
                      setInspectorWidth((w) =>
                        Math.max(
                          340,
                          Math.min(600, w + (e.key === "ArrowLeft" ? 10 : -10)),
                        ),
                      );
                    }
                  }}
                />
              )}
              <Suspense
                fallback={inspectorVisible ? <div role="status" className="inspector">{t("brainShell.loadingReader")}</div> : null}
              >
                <DocumentInspector
                  libraryId={library.library_id}
                  hidden={!inspectorVisible}
                  expanded={readerExpanded}
                  onExpand={() => setReaderExpanded((v) => !v)}
                  doc={selected}
                  initialTab={inspectorTab}
                  onTabChange={setInspectorTab}
                  evidenceNavigation={evidenceNavigation}
                  onVersion={(version) =>
                    setSelected((d) => (d ? { ...d, version } : d))
                  }
                  onMove={(doc) =>
                    setOrganizationTarget({
                      action: "move-files",
                      docs: [doc],
                    })
                  }
                  refreshKey={libraryVersions + ":" + library.organization_revision}
                  match={
                    hasSearchResults
                      ? matches.find(
                          (m) => m.document_id === selected.document_id,
                        )
                      : undefined
                  }
                  onClose={closeInspector}
                  onUpdate={update}
                  onDelete={(doc) => setDeleteTarget({ kind: "document", doc })}
                  open={open}
                  onOpen={(value) => {
                    if (value) previewOrigin.current = document.activeElement as HTMLElement;
                    setOpen(value);
                  }}
                  onPreviewClose={() => {
                    const opener = previewOrigin.current;
                    if (opener?.isConnected && opener.getClientRects().length) opener.focus();
                    else {
                      const fallback = root?.querySelector<HTMLButtonElement>(".inspector .open-file");
                      if (fallback?.getClientRects().length) fallback.focus();
                      else input.current?.focus();
                    }
                  }}
                />
              </Suspense>
            </>
          )}
        </div>
      </div>
      <input
        className="sr-only"
        type="file"
        ref={fileInput}
        tabIndex={-1}
        multiple
        aria-label={t("brainShell.uploadFiles")}
        onChange={(e) => {
          addFiles(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />
      <input
        className="sr-only"
        type="file"
        ref={updateInput}
        tabIndex={-1}
        aria-label={t("brainShell.updateSelectedFile")}
        onChange={(e) => {
          if (e.target.files?.[0] && updateDoc.current)
            addFiles([e.target.files[0]], updateDoc.current);
          e.target.value = "";
        }}
      />
      <OrganizationDialog
        target={organizationTarget}
        folders={library.folders}
        onClose={() => setOrganizationTarget(undefined)}
        onDone={async (result) => {
          if (
            result.paths &&
            folder &&
            (folder === result.paths.from ||
              folder.startsWith(result.paths.from + " / "))
          )
            setFolder(result.paths.to + folder.slice(result.paths.from.length));
          await load(true);
          setSearchNonce((n) => n + 1);
        }}
      />
      <DeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(undefined)}
        onDelete={async (target) => {
          if (target.kind === "document") {
            await api("delete-document", {
              document_id: target.doc.document_id,
              expected_version: target.doc.version,
            });
            setMatches((ms) =>
              ms.filter((d) => d.document_id !== target.doc.document_id),
            );
            closeInspector();
            setSelected(undefined);
            setSelectedIds([]);
            setOpen(false);
            transfers.forgetDocument(target.doc.document_id);
          } else await unfileFolder(target.folder);
          setSearchNonce((n) => n + 1);
          await load(true);
        }}
      />
      {dragging && (
        <div className="drop-overlay">
          <Upload size={36} />
          <h2>{t("brainShell.dropFilesToImport")}</h2>
        </div>
      )}
    </div>
  );
}
