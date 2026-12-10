import { sameValue } from "../shared/api/client";
import { apiUrl, rebaseServerUrl, runtime } from "../shared/runtime";
import FocusPanel from "../features/brain/FocusPanel";
import ChangedSincePanel from "../features/brain/ChangedSincePanel";
import FreshnessPanel from "../features/brain/FreshnessPanel";
import OrganizationPanel from "../features/brain/OrganizationPanel";
import TransfersPanel from "../features/brain/TransfersPanel";
import SectionNav from "../features/brain/SectionNav";
import type { BrainView, DocRef } from "../features/brain/types";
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
import OriginalInventory from "../features/library/components/OriginalInventory";
import {
  MoreHorizontal,
  Upload,
  ChevronRight,
  Search,
  Download,
  X,
  Archive,
  RefreshCw,
} from "lucide-react";
import {
  api,
  peekCachedLibrary,
  waitForJob,
  type Job,
  type SearchResponse,
  folderCounts,
  type Doc,
  type Library,
  type Link,
  type SearchAnswer,
} from "../shared/api/client";
import {
  usePreference,
  reconcilePresentation,
  immediateFolders,
} from "../shared/presentation/format";
import Sidebar from "../features/library/components/Sidebar";
import SearchBar, { type Mode } from "../features/search/components/SearchBar";
import FileList, { type SelectionEvent } from "../features/library/components/FileList";
const DocumentInspector = lazy(() => import("../features/reader/components/DocumentInspector"));
import LibraryNotes from "../features/notes/LibraryNotes";
import AskAnswer from "../features/search/components/AskAnswer";
import { useTransfers } from "../features/transfers/useTransfers";
import TransferPanel, { ImportFormats } from "../features/transfers/TransferPanel";
import { ConnectedWorkspace } from "../features/library/components/ConnectedWorkspace";
import ReaderNavigator from "../features/reader/components/ReaderNavigator";
import { emptySearchMessage, hasNoStrongMatch, reconcileSearchMatches, sortSearchMatches } from "../features/search/presentation";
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
  const pageCursors = useRef<(string | undefined)[]>([undefined]);
  const pageIndex = useRef(0);
  const libraryAbort = useRef<AbortController | undefined>(undefined);
  const taxonomyCursor = useRef("");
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
  const [mode, setMode] = usePreference<Mode>(
    library.library_id,
    "searchToolMode",
    "semantic",
    (v) => ["semantic", "grep"].includes(v),
  );
  const [evaluate, setEvaluate] = usePreference(
    library.library_id,
    "ask",
    false,
    (v) => typeof v === "boolean",
  );
  const [loadedScope, setLoadedScope] = useState("");
  const [sort, setSort] = useState("filename"),
    [descending, setDescending] = useState(false);
  const wantedScope = JSON.stringify([folder, group, recent, sort, descending]);
  const [query, setQuery] = useState(""),
    [submitted, setSubmitted] = useState(""),
    [searchNonce, setSearchNonce] = useState(0);
  const [rawMatches, setMatches] = useState<Doc[]>([]),
    [searching, setSearching] = useState(false),
    [searchError, setSearchError] = useState(""),
    [unavailable, setUnavailable] = useState(false),
    [answer, setAnswer] = useState<SearchAnswer>({ status: "not_requested" });
  const [inspectorVisible, setInspectorVisible] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [selected, setSelected] = useState<Doc>(),
    [selectedIds, setSelectedIds] = useState<string[]>([]),
    [inspectorTab, setInspectorTab] = useState("preview"),
    [chosenLink, setChosenLink] = useState<Link>(),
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
  const [dragging, setDragging] = useState(false),
    [downloadBusy, setDownloadBusy] = useState(false);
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
  const answering = matches.filter((d) => d.answer_check?.status === "answers").length;
  const emptySearch = emptySearchMessage(answer, evaluate, unavailable);
  const searchIntent = JSON.stringify([
    submitted,
    mode,
    evaluate,
    folder,
    group,
    searchNonce,
  ]);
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
    async (more = false, quiet = false, previous = false, taxonomy = false) => {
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
        const p = new URLSearchParams({
          limit: "60",
          recent: String(recent),
          sort,
          descending: String(descending),
        });
        let cursor: string | undefined;
        if (previous) cursor = pageCursors.current[Math.max(0, pageIndex.current - 1)];
        else if (more) cursor = library.next_cursor || undefined;
        else if (taxonomy) cursor = pageCursors.current[pageIndex.current];
        if (cursor) p.set("cursor", cursor);
        if (taxonomyCursor.current) p.set("taxonomy_after", taxonomyCursor.current);
        if (folder !== undefined) p.set("folder", folder);
        if (group) p.set("group", group);
        const action = "library?" + p;
        const targetPage = previous ? Math.max(0, pageIndex.current - 1)
          : more ? pageIndex.current + 1 : taxonomy ? pageIndex.current : 0;
        const targetCursors = more
          ? [...pageCursors.current.slice(0, pageIndex.current + 1), cursor]
          : !previous && !taxonomy ? [undefined] : pageCursors.current;
        const applyPage = (r: Library) => {
          pageIndex.current = targetPage;
          pageCursors.current = targetCursors;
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
        if (folder && !taxonomyCursor.current && !r.taxonomy_has_more && !(folder in folderCounts(r.folders))) {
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
        if (group && !taxonomyCursor.current && !r.taxonomy_has_more && !r.groups.includes(group)) setGroup(undefined);
      } catch (e) {
        if (generation === libraryGeneration.current && (e as Error).name !== "AbortError")
          setError((e as Error).message);
      } finally {
        if (generation === libraryGeneration.current) setLoading(false);
        if (activeLibrary.current?.generation === generation)
          activeLibrary.current = undefined;
      }
    },
    [folder, group, recent, sort, descending, library.next_cursor, simple],
  );
  useEffect(() => {
    taxonomyCursor.current = "";
    void load();
    return () => libraryAbort.current?.abort();
  }, [folder, group, recent, sort, descending]);
  useEffect(() => {
    let busy = false;
    let canceled = false;
    const poll = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const next =
          await api<
            Pick<
              Library,
              "library_id" | "index_revision" | "organization_revision" | "manual_revision" | "processing"
            >
          >("progress");
        if (canceled) return;
        if (
          next.index_revision !== library.index_revision ||
          next.organization_revision !== library.organization_revision ||
          next.manual_revision !== library.manual_revision ||
          next.library_id !== library.library_id
        )
          await load(false, true);
        else
          setLibrary((old) =>
            old.processing === next.processing
              ? old
              : { ...old, processing: next.processing },
          );
      } catch {
        /* Next visible poll retries. */
      } finally {
        busy = false;
      }
    };
    const interval = setInterval(() => void poll(), 4000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      canceled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [load, library.library_id, library.index_revision, library.organization_revision, library.manual_revision]);
  useEffect(() => {
    const revision = JSON.stringify([
      libraryVersions,
      library.organization_revision,
      library.index_revision,
    ]);
    wantedSearch.current = { intent: searchIntent, revision };
    if (!submitted || loadedScope !== wantedScope) {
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
    const request = { intent: searchIntent, revision, controller: c };
    activeSearch.current = request;
    searchAbort.current = c;
    setSearching(true);
    setSearchError("");
    let succeeded = false;
    api<SearchResponse | Job<SearchResponse>>(
      evaluate ? "ask" : "search",
      evaluate ? { query: submitted, folder, group } : { query: submitted, mode, folder, group, limit: 40 },
      c.signal,
    )
      .then(async (reply) => {
        const present = (r: SearchResponse) => {
        if (n !== searchGeneration.current) return;
        succeeded = true;
        setMatches(r.matches);
        setResultIntent(searchIntent);
        setUnavailable(r.answer?.status === "unavailable");
        setAnswer(r.answer || { status: "not_requested" });
        if (r.status === "indexing_disabled")
          setSearchError(
            t("shell.indexingDisabled"),
          );
        };
        if ("job_id" in reply) await waitForJob(reply, c.signal, present);
        else present(reply);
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
          wantedSearch.current.intent === request.intent &&
          wantedSearch.current.revision !== request.revision
        )
          setSearchCompletion((value) => value + 1);
      });
  }, [
    searchIntent,
    submitted,
    mode,
    evaluate,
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
    if (loading || searching || open || chosenLink) return;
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
      setChosenLink(undefined);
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
  /** Opens a file the server named only by id (focus, what changed): the reader needs its full record. */
  const openRef = useCallback(
    async (ref: DocRef) => {
      try {
        const query = new URLSearchParams({ id: ref.document_id, section: "summary" });
        if (ref.version) query.set("version", ref.version);
        const found = await api<{ document: Doc }>("document?" + query);
        openDoc(found.document);
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [openDoc],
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
    setChosenLink(undefined);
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
    setSubmitted("");
    setQuery("");
    setMatches([]);
    setSearchError("");
    setSearching(false);
    setUnavailable(false);
    setSelected(undefined);
    setSelectedIds([]);
    setChosenLink(undefined);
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
      await load(false, true);
      if (updating) {
        select(doc);
        // An explicit successful update opens the newly stored version.
        setSelected(doc);
      }
    },
    onOpen: (doc) => { openDoc(doc); setSelected(doc); },
  });
  const { addFiles } = transfers;
  function update(d: Doc) {
    updateDoc.current = d;
    updateInput.current?.click();
  }
  async function bulkDownload() {
    setDownloadBusy(true);
    setError("");
    try {
      const r = await fetch(apiUrl("bulk-download"), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...runtime.writeHeaders },
        body: JSON.stringify({
          prepare: true,
          documents: selection.map((d) => ({
            document_id: d.document_id,
            version: d.version,
          })),
        }),
      });
      if (!r.ok) {
        const e = await r.json();
        throw new Error(
          e.error +
            (e.failures
              ? " " +
                e.failures
                  .map(
                    (f: { document_id: string; error: string }) =>
                      (selection.find((d) => d.document_id === f.document_id)
                        ?.filename || f.document_id) +
                      ": " +
                      f.error,
                  )
                  .join("; ")
              : ""),
        );
      }
      const submitted = await r.json();
      const { url } = submitted.job_id ? await waitForJob<{url: string}>(submitted) : submitted;
      const a = document.createElement("a");
      a.href = rebaseServerUrl(url);
      a.download = t("shell.archiveName");
      a.click();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDownloadBusy(false);
    }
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
      query={submitted}
      evaluate={evaluate}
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
        setOrganizationTarget({ action: "move-documents", docs })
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
          + (evaluate ? " · " + t("shell.answerCount", { count: answering }) : "")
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
          onNextTaxonomy={library.taxonomy_has_more ? () => { taxonomyCursor.current = library.taxonomy_next_after || ""; void load(false, false, false, true); } : undefined}
          onFirstTaxonomy={taxonomyCursor.current ? () => { taxonomyCursor.current = ""; void load(false, false, false, true); } : undefined}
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
          onSubmit={(searchQuery) => {
            if (searchQuery.trim()) {
              setSubmitted(searchQuery.trim());
              setSearchNonce((n) => n + 1);
              if (!browsing || view === "library") onView("search");
            } else clear();
          }}
          onClear={clear}
          mode={mode}
          onMode={(value) => { setMode(value); setSubmitted(""); }}
          evaluate={evaluate}
          onEvaluate={(value) => { setEvaluate(value); setSubmitted(""); if (value) setMode("semantic"); }}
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
                  <Menu.Label className="menu-label">{t("brainShell.browse")}</Menu.Label>
                  <Menu.Item onSelect={() => setInventoryOpen(true)}>
                    <Archive size={14} aria-hidden="true" /> {t("brainShell.browseAllOriginals")}</Menu.Item>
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
            {view === "focus" && <FocusPanel onOpen={(ref) => void openRef(ref)} />}
            {view === "changes" && <ChangedSincePanel onOpen={(ref) => void openRef(ref)} />}
            {view === "freshness" && <FreshnessPanel onOpen={(doc) => openDoc(doc)} />}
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
                folders={Object.keys(folderCounts(library.folders)).filter(Boolean).sort((a, b) => a.localeCompare(b))}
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
                  <LibraryNotes onOpen={openDoc} />
                </div>
              </div>}
            </div>}
            {browsing && selection.length > 1 && (
              <div className="bulk-toolbar">
                <strong>{t("shell.selectedCount", { count: selection.length })}</strong>
                <span>{t("brainShell.loadedFilesOnly")}</span>
                <button
                  disabled={downloadBusy}
                  onClick={() => void bulkDownload()}
                >
                  <Download size={15} />
                  {downloadBusy ? t("brainShell.preparing") : t("brainShell.downloadSelected")}
                </button>
                <button
                  title={t("brainShell.moveSelectedFiles")}
                  onClick={() =>
                    setOrganizationTarget({
                      action: "move-documents",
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
                  <strong>{evaluate ? t("brainShell.askSemanticLocalCheck") : mode === "grep" ? t("brainShell.searchGrep") : t("brainShell.searchSemantic")}</strong>
                  <span>
                    {evaluate
                      ? t("brainShell.askFindsTheBestPassages")
                      : mode === "grep" ? t("brainShell.theseFilesContainMatchingExtracted") : t("brainShell.resultsAreRetrievedByMeaning")}
                  </span>
                </div>
                {!searching && !searchError && hasNoStrongMatch(rawMatches, mode, evaluate) && (
                  <p className="notice" role="status">
                    {t("brainShell.noStrongMatchForThis")}</p>
                )}
                {searchError && (
                  <p className="notice error" role="alert">
                    {searchError}
                    <button onClick={() => setSearchNonce((n) => n + 1)}>
                      {t("brainShell.retrySearch")}</button>
                  </p>
                )}
                {!searching && evaluate && hasSearchResults && matches.length > 0 && (
                  <AskAnswer
                    answer={answer}
                    matches={matches}
                    onOpen={(doc, evidenceId) => {
                      select(doc);
                      setSelected(doc);
                      setInspectorTab("evidence");
                      setEvidenceNavigation((old) => ({
                        sequence: (old?.sequence || 0) + 1,
                        document_id: doc.document_id,
                        version: doc.version,
                        evidence_id: evidenceId,
                      }));
                      setInspectorVisible(true);
                      setReaderExpanded(true);
                    }}
                  />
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
                          {evaluate && (
                            <button onClick={() => setEvaluate(false)}>
                              {t("brainShell.showRelatedFiles")}</button>
                          )}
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
                      {pageIndex.current > 0 && <button disabled={loading} onClick={() => void load(false, false, true)}>{t("brainShell.previousPage")}</button>}
                      {library.has_more && (
                        <button
                          disabled={loading}
                          onClick={() => void load(true)}
                        >
                          {t("brainShell.nextPage")}</button>
                      )}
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
                  visibleIds={visibleDocs.map((d) => d.document_id)}
                  initialTab={inspectorTab}
                  onTabChange={setInspectorTab}
                  evidenceNavigation={evidenceNavigation}
                  onVersion={(version) =>
                    setSelected((d) => (d ? { ...d, version } : d))
                  }
                  onMove={(doc) =>
                    setOrganizationTarget({
                      action: "move-documents",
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
                  evaluate={evaluate}
                  unavailable={unavailable}
                  onClose={closeInspector}
                  onSelect={openDoc}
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
                  link={chosenLink}
                  onLink={setChosenLink}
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
          await load(false, true);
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
          } else await api("delete-folder", { folder: target.folder });
          setSearchNonce((n) => n + 1);
          await load(false, true);
        }}
      />
      <OriginalInventory open={inventoryOpen} onOpenChange={setInventoryOpen} onOpen={openDoc} />
      {dragging && (
        <div className="drop-overlay">
          <Upload size={36} />
          <h2>{t("brainShell.dropFilesToImport")}</h2>
        </div>
      )}
    </div>
  );
}
