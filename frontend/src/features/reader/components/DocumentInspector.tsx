import { readOriginalText, downloadOriginal } from "../../../shared/api/client";
import { defaultIsRulesFile, useHost, usePathLabels } from "../../../shared/host";
import RulesList from "./RulesList";
import { useEffect, useState, useRef, useId } from "react";
import { createPortal } from "react-dom";
import * as Tabs from "@radix-ui/react-tabs";
import * as Menu from "@radix-ui/react-dropdown-menu";
import * as Dialog from "@radix-ui/react-dialog";
import Markdown from "./MarkdownRenderer";
import ReaderTools from "./ReaderTools";
import { useAppearance } from "../../appearance/preferences";
import DOMPurify from "dompurify";
import {
  ArrowLeft,
  Info,
  X,
  Download,
  ExternalLink,
  MoreHorizontal,
  FilePlus2,
  FolderInput,
  History,
  Trash2,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  VersionsIcon,
  EvidenceIcon,
  DocumentIcon as FileText,
} from "../../../shared/components/KnowledgeIcons";
import {
  api,
  kind,
  fileUrl,
  location,
  indexingLabel,
  isImage,
  type Doc,
  type Detail,
  type SearchEvidence,
  useDataRevision,
} from "../../../shared/api/client";
import { contextualTitle } from "../../library/presentation";
import { searchEvidence, passagePreview } from "../../search/evidence";
import OrganizationHistory from "../../organization/components/OrganizationHistory";
import ImageDescription from "./ImageDescription";
import { useT, kindWord } from "../../../shared/words";
import { usePortalContainer } from "../../../shared/root";
import { useCssValues } from "../../../shared/root";
import { WrittenBy } from "../../brain/WrittenBy";

export function Preview({
  doc,
  libraryId,
  active = true,
  toolSlot,
}: {
  doc: Doc;
  libraryId?: string;
  active?: boolean;
  // The inspector bar's place for find and section jump; inline when absent.
  toolSlot?: HTMLElement | null;
}) {
  const t = useT();
  const dataRevision = useDataRevision();
  const [visibleRevision, setVisibleRevision] = useState(dataRevision);
  useEffect(() => {
    if (active) setVisibleRevision(dataRevision);
  }, [active, dataRevision]);
  const [text, setText] = useState("");
  const proseRef = useRef<HTMLDivElement>(null);
  const outlineId = useId();
  const [headings, setHeadings] = useState<
    { id: string; text: string; level: number }[]
  >([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { theme } = useAppearance();
  const previewColors = useCssValues(["--preview-font", "--preview-ink", "--preview-surface"]);
  const preview = { font: previewColors["--preview-font"], ink: previewColors["--preview-ink"], surface: previewColors["--preview-surface"] };
  const k = kind(doc);
  // The brain keeps the extracted text of a file's current version only (the original of any version is kept).
  const extracted = k === "CSV" || k === "Word" || k === "PDF";
  const [extractedNote, setExtractedNote] = useState("");
  // Original bytes are immutable at a pinned version. Extracted text can change when the file gets a new version.
  const extractionRevision = extracted ? visibleRevision : "";
  useEffect(() => {
    setText("");
    setExtractedNote("");
    setError("");
    setLoading(true);
    const c = new AbortController();
    if (["Text", "Markdown", "HTML"].includes(k)) {
      readOriginalText(doc, c.signal)
        .then(setText)
        .catch((e) => {
          if (e.name !== "AbortError") setError(e.message);
        })
        .finally(() => {
          if (!c.signal.aborted) setLoading(false);
        });
    } else if (extracted) {
      api<{ text: string; current_version: string }>(
        `document?id=${encodeURIComponent(doc.document_id)}`,
        undefined,
        c.signal,
      )
        .then((result) => {
          if (c.signal.aborted) return;
          if (result.current_version !== doc.version) setExtractedNote(t("documentInspector.extractedCurrentOnly"));
          else {
            setText(result.text);
            if (k === "PDF") setExtractedNote(t("documentInspector.pdfTextOnly"));
          }
        })
        .catch((e) => {
          if (!c.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!c.signal.aborted) setLoading(false);
        });
    } else setLoading(false);
    return () => c.abort();
  }, [doc.document_id, doc.version, k, extractionRevision]);
  useEffect(() => {
    const root = proseRef.current;
    if (!root || loading || error || k !== "Markdown") {
      setHeadings([]);
      return;
    }
    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>("h1,h2,h3,h4"),
    ).slice(0, 80);
    setHeadings(
      nodes.map((node, index) => {
        const id = `${outlineId}-section-${index}`;
        node.id = id;
        node.tabIndex = -1;
        return {
          id,
          text: node.textContent || t("documentInspector.section"),
          level: Number(node.tagName.slice(1)),
        };
      }),
    );
  }, [text, loading, error, k, outlineId]);
  if (error)
    return (
      <p role="status">
        {error} {t("documentInspector.metadataHistoryAndDownloadRemain")}<a
          href={fileUrl(doc, true)}
          onClick={(e) => {
            e.preventDefault();
            void downloadOriginal(doc);
          }}
        >
          {t("documentInspector.downloadOriginal")}</a>
      </p>
    );
  if (loading)
    return (
      <p className="secondary" role="status">
        {t("documentInspector.loadingPreview")}</p>
    );
  if (k === "Image")
    return (
      <img
        className="image-preview"
        src={fileUrl(doc)}
        alt={doc.filename}
        onError={() => setError(t("documentInspector.imagePreviewFailed"))}
      />
    );
  if (k === "HTML")
    return (
      <iframe
        className="html-preview"
        title={doc.filename}
        sandbox=""
        srcDoc={
          '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:; form-action &#39;none&#39;; base-uri &#39;none&#39;">' +
          `<style>:root{color-scheme:${theme}}body{margin:0;padding:8px;font:15px/23px ${preview.font};color:${preview.ink};background:${preview.surface};overflow-wrap:anywhere}h1,h2,h3{font-size:16px;line-height:22px}pre,table{display:block;max-width:100%;overflow:auto}pre{white-space:pre;font-size:13px}</style>` +
          DOMPurify.sanitize(text, {
            FORBID_TAGS: [
              "script",
              "iframe",
              "object",
              "embed",
              "meta",
              "base",
              "link",
              "form",
              "input",
              "button",
              "textarea",
              "select",
              "style",
              "svg",
              "math",
            ],
            FORBID_ATTR: [
              "href",
              "src",
              "srcset",
              "action",
              "formaction",
              "xlink:href",
              "poster",
              "background",
              "style",
            ],
          })
        }
      />
    );
  // One quiet row: jump to a section, or open the find field.
  const toolbar = (
    <div className="reader-toolbar">
      <ReaderTools
        content={proseRef}
        ready={!loading}
        identity={doc.document_id + ":" + doc.version}
        libraryId={libraryId}
      />
      {headings.length > 0 && (
        <label className="document-outline">
          <span className="sr-only">{t("documentInspector.onThisPage")}</span>
          <select
            aria-label={t("documentInspector.onThisPage")}
            value=""
            onChange={(e) => {
              const node = document.getElementById(e.target.value);
              node?.scrollIntoView({ block: "start", behavior: "auto" });
              node?.focus({ preventScroll: true });
            }}
          >
            <option value="">{t("documentInspector.jumpToSection")}</option>
            {headings.map((h) => (
              <option key={h.id} value={h.id}>
                {" ".repeat(Math.max(0, h.level - 1))}
                {h.text}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
  if (k === "Markdown")
    return (
      <div className="document-text-preview">
        {toolSlot ? createPortal(toolbar, toolSlot) : toolbar}
        <div className="prose" ref={proseRef}>
          <Markdown
            components={{
              p: ({ children }) => {
                return <p>{children}</p>;
              },
              img: () => null,
              a: ({ children }) => <span>{children}</span>,
            }}
          >
            {text}
          </Markdown>
        </div>
      </div>
    );
  if (k === "Text" || extracted)
    return (
      <div className="document-text-preview">
        <ReaderTools
          content={proseRef}
          ready={!loading}
          identity={doc.document_id + ":" + doc.version}
          libraryId={libraryId}
        />
        {extractedNote && (
          <p className="extracted-preview-label">
            {extractedNote}{" "}
            <a href={fileUrl(doc)} target="_blank" rel="noopener noreferrer">{t("documentInspector.openOriginal")}</a>
          </p>
        )}
        <div ref={proseRef}>
          <pre className="text-preview">{text}</pre>
        </div>
      </div>
    );
  return (
    <p className="secondary">
      {t("documentInspector.thisFormatHasNoBrowser")}</p>
  );
}
/** The lines of a search hit: each is "number: text", and the line that matched is marked. */
function GrepLines({ e }: { e: SearchEvidence }) {
  return (
    <pre className="complete-passage grep-lines">
      {e.text.split("\n").map((line, i) => {
        const hit = e.line_number !== undefined && line.startsWith(e.line_number + ": ");
        return hit ? <mark key={i}>{line + "\n"}</mark> : line + "\n";
      })}
    </pre>
  );
}
export function EvidencePassage({
  e,
  highlight = false,
}: {
  e: SearchEvidence;
  highlight?: boolean;
}) {
  const t = useT();
  return (
    <div className="passage" id={"evidence-" + e.evidence_id}>
      <a
        href={"#evidence-" + e.evidence_id}
        onClick={(event) => {
          // Stay inside the host page: no hash change, just bring the passage into view.
          event.preventDefault();
          event.currentTarget.closest(".passage")?.scrollIntoView({ block: "nearest" });
        }}
      >{location(e)}</a>
      <small>
        {e.basis === "description" ? t("documentInspector.imageDescription") : t("documentInspector.textEvidence")}
      </small>
      {e.basis === "grep" ? (
        <GrepLines e={e} />
      ) : (
        <>
          {e.text && (
            <p>
              {highlight ? (
                <mark>{passagePreview(e, 900)}</mark>
              ) : (
                passagePreview(e, 900)
              )}
            </p>
          )}
          {e.text.length > 900 && (
            <details>
              <summary>{t("documentInspector.viewCompletePassage")}</summary>
              <pre className="complete-passage">{e.text}</pre>
            </details>
          )}
        </>
      )}
    </div>
  );
}
export default function DocumentInspector(p: {
  libraryId?: string;
  doc: Doc;
  hidden?: boolean;
  expanded?: boolean;
  onExpand?: () => void;
  initialTab?: string;
  onTabChange?: (tab: string) => void;
  evidenceNavigation?: {
    sequence: number;
    document_id: string;
    version: string;
    evidence_id?: string;
    agent?: boolean;
  };
  onVersion: (v: string) => void;
  onMove: (d: Doc) => void;
  refreshKey?: string;
  match?: Doc;
  onClose: () => void;
  onUpdate: (d: Doc) => void;
  onDelete: (d: Doc) => void;
  open: boolean;
  onOpen: (v: boolean) => void;
  onPreviewClose: () => void;
}) {
  const t = useT();
  const paths = usePathLabels();
  const host = useHost();
  const portalContainer = usePortalContainer();
  const closeRef = useRef<HTMLButtonElement>(null);
  const readingContent = useRef<HTMLDivElement>(null);
  const [toolSlot, setToolSlot] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!p.expanded || p.hidden) return;
    const frame = requestAnimationFrame(() => closeRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [p.doc.document_id, p.doc.version, p.expanded, p.hidden]);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    // Keep row/card focus available for range selection and keyboard browsing.
  }, [p.doc.document_id]);
  const [loadedDetail, setDetail] = useState<Detail>();
  const [versionSelection, setVersionSelection] = useState({
    id: p.doc.document_id,
    source: p.doc.version,
    version: p.doc.version,
    request: p.evidenceNavigation?.sequence,
  });
  const evidenceRequest = p.evidenceNavigation;
  const requestedVersion =
    evidenceRequest?.document_id === p.doc.document_id &&
    evidenceRequest.version === p.match?.version &&
    evidenceRequest.sequence !== versionSelection.request
      ? evidenceRequest.version
      : undefined;
  // A different selection must never paint or request the previous file's version.
  const version =
    requestedVersion ||
    (versionSelection.id === p.doc.document_id &&
    versionSelection.source === p.doc.version
      ? versionSelection.version
      : p.doc.version);
  const setVersion = (value: string) =>
    setVersionSelection({
      id: p.doc.document_id,
      source: p.doc.version,
      version: value,
      request: p.evidenceNavigation?.sequence,
    });
  const detail =
    loadedDetail?.document.document_id === p.doc.document_id &&
    loadedDetail.document.version === version
      ? loadedDetail
      : undefined;
  const [localTab, setLocalTab] = useState(p.initialTab || "preview");
  const tab = p.onTabChange ? p.initialTab || "preview" : localTab;
  const setTab = (value: string) => {
    setLocalTab(value);
    p.onTabChange?.(value);
  };
  const [history, setHistory] = useState<{
    versions: Doc[];
    has_more: boolean;
    head: string;
  }>();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const historyGeneration = useRef(0);
  useEffect(() => {
    historyGeneration.current++;
    setHistory(undefined);
    setHistoryOpen(false);
    setHistoryBusy(false);
  }, [p.doc.document_id, p.refreshKey]);
  const priorVersion = useRef({
    id: p.doc.document_id,
    version: p.doc.version,
  });
  useEffect(() => {
    if (
      priorVersion.current.id === p.doc.document_id &&
      priorVersion.current.version !== p.doc.version
    )
      setHistoryOpen(true);
    priorVersion.current = { id: p.doc.document_id, version: p.doc.version };
  }, [p.doc.document_id, p.doc.version]);
  async function loadHistory(more = false) {
    if (historyBusy) return;
    setHistoryBusy(true);
    const identity = p.doc.document_id;
    const generation = historyGeneration.current;
    try {
      const result = await api<{
        versions: Doc[];
        has_more: boolean;
        head: string;
      }>(
        `history?id=${encodeURIComponent(identity)}&offset=${more ? history?.versions.length || 0 : 0}${more && history ? "&head=" + history.head : ""}`,
      );
      if (generation !== historyGeneration.current) return;
      setHistory((old) => ({
        ...result,
        versions: more
          ? [...(old?.versions || []), ...result.versions]
          : result.versions,
      }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      if (generation === historyGeneration.current) setHistoryBusy(false);
    }
  }
  useEffect(() => {
    if (!p.hidden && (tab === "history" || historyOpen) && !history)
      void loadHistory();
  }, [tab, historyOpen, history, p.hidden]);
  const [error, setError] = useState("");
  useEffect(
    () => setTab(p.initialTab || "preview"),
    [p.doc.document_id, p.initialTab],
  );
  useEffect(() => {
    const request = p.evidenceNavigation;
    if (
      request?.document_id === p.doc.document_id &&
      request.version === p.match?.version
    ) {
      setVersion(request.version);
      setTab("evidence");
    }
  }, [p.evidenceNavigation?.sequence]);
  useEffect(() => {
    if (p.hidden) return;
    const c = new AbortController();
    setDetail((old) =>
      old?.document.document_id === p.doc.document_id &&
      old.document.version === version
        ? old
        : undefined,
    );
    setError("");
    api<Detail>(
      "document?id=" + encodeURIComponent(p.doc.document_id),
      undefined,
      c.signal,
    )
      .then((r) => {
        if (!c.signal.aborted) {
          setDetail(r);
          // The brain sends the version list newest first, the way the Versions tab shows it.
          if (r.versions.length > 1)
            setHistory({
              versions: r.versions,
              has_more: false,
              head: r.current_version,
            });
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => c.abort();
  }, [
    p.doc.document_id,
    version,
    p.refreshKey,
    retry,
    p.hidden,
  ]);
  const doc =
    detail?.document.document_id === p.doc.document_id &&
    detail.document.version === version
      ? detail.document
      : history?.versions.find(
          (item) =>
            item.document_id === p.doc.document_id && item.version === version,
        ) || { ...p.doc, version };
  const historical = detail && version !== detail.current_version;
  const previewIdentity = `${p.libraryId || ""}:${doc.document_id}:${doc.version}`;
  const [openedPreview, setOpenedPreview] = useState<string>();
  useEffect(() => {
    if (!p.hidden && tab === "preview") setOpenedPreview(previewIdentity);
    else
      setOpenedPreview((previous) =>
        previous === previewIdentity ? previous : undefined,
      );
  }, [p.hidden, previewIdentity, tab]);
  // A selected row stays mounted behind the library. Keep an opened original
  // warm, but do not load another file until the reader is actually opened.
  const renderPreview = !p.hidden || openedPreview === previewIdentity;
  const matched =
    p.match?.document_id === doc.document_id &&
    p.match?.version === version &&
    !historical
      ? p.match
      : undefined;
  const rows = matched ? searchEvidence(matched) : [];
  const evidenceRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (tab === "evidence" && matched && detail) {
      const frame = requestAnimationFrame(() => {
        const request = p.evidenceNavigation;
        if (request?.agent && request.evidence_id) {
          const passage = document.getElementById(
            "evidence-" + request.evidence_id,
          );
          if (passage && evidenceRef.current?.contains(passage)) {
            passage.dataset.agentHighlight = "true";
            passage.scrollIntoView({ block: "nearest" });
          }
        } else evidenceRef.current?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
    if (!matched && tab === "evidence") setTab("preview");
  }, [tab, matched, detail]);
  return (
    <aside
      tabIndex={-1}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
          const field = e.currentTarget.querySelector<HTMLInputElement>(
            '[data-reader-find]',
          );
          if (field) {
            e.preventDefault();
            field.focus();
            field.select();
          }
        }
      }}
      className={"inspector" + (p.hidden ? " hidden" : "")}
      aria-label={p.hidden ? undefined : t("documentInspector.documentInspector")}
      aria-hidden={p.hidden || undefined}
    >
      <Tabs.Root value={tab} onValueChange={setTab}>
        {/* One bar: title, meta, tabs and the reading tools; it stacks in the narrow inspector. */}
        <div className="inspector-bar">
      <div className="inspector-heading">
        <div>
          <h2 title={doc.filename}>
            {contextualTitle(
              doc.filename,
              detail?.organization?.folder || p.doc.folder,
            )}
          </h2>
          <p className="secondary">
            {historical
              ? t("documentInspector.historicalVersion")
              : paths.label((detail ? detail.organization?.folder : p.doc.folder) || "") ||
                t("documentInspector.unfiled")}{" "}
          </p>
        </div>
        <button
          className="reader-expand"
          aria-label={p.expanded ? t("documentInspector.showFileList") : t("documentInspector.expandReader")}
          title={p.expanded ? t("documentInspector.showTheFileListBeside") : t("documentInspector.expandReader")}
          onClick={p.onExpand}
        >
          {p.expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          <span>{p.expanded ? t("documentInspector.showFileList") : t("documentInspector.expandReader")}</span>
        </button>
        <button
          ref={closeRef}
          className={
            p.expanded ? "reader-back close-inspector" : "icon close-inspector"
          }
          aria-label={p.expanded ? t("documentInspector.backToLibrary") : t("documentInspector.closeInspector")}
          onClick={() => {
            setTab("preview");
            p.onClose();
          }}
        >
          {p.expanded ? (
            <>
              <ArrowLeft size={16} /> {t("documentInspector.backToLibrary")}</>
          ) : (
            <X size={20} />
          )}
        </button>
      </div>
      <div className="inspector-meta">
        <span title={doc.filename}>
          {kindWord(t, kind(doc))} · {version}
          {doc.created_at
            ? " · " + t("documentInspector.savedOn", { date: new Date(doc.created_at).toLocaleDateString() })
            : ""}
        </span>
        <Menu.Root>
          <Menu.Trigger asChild>
            <button className="icon" aria-label={t("documentInspector.documentActions")} title={t("documentInspector.documentActions")}>
              <MoreHorizontal />
            </button>
          </Menu.Trigger>
          <Menu.Portal container={portalContainer}>
            <Menu.Content className="menu" align="end">
              <Menu.Item
                onSelect={() =>
                  p.onUpdate({
                    ...p.doc,
                    version: detail?.current_version || p.doc.version,
                  })
                }
              >
                <FilePlus2 size={14} aria-hidden="true" /> {t("documentInspector.updateFile")}</Menu.Item>
              <Menu.Item
                disabled={!!historical}
                onSelect={() =>
                  p.onMove({
                    ...p.doc,
                    version: detail?.current_version || p.doc.version,
                  })
                }
              >
                <FolderInput size={14} aria-hidden="true" /> {t("documentInspector.moveTo")}</Menu.Item>
              <Menu.Item onSelect={() => setTab("history")}>
                <History size={14} aria-hidden="true" /> {t("documentInspector.viewVersions")}</Menu.Item>
              <Menu.Separator className="menu-separator" />
              <Menu.Item
                className="menu-danger"
                onSelect={() =>
                  p.onDelete({
                    ...p.doc,
                    version: detail?.current_version || p.doc.version,
                  })
                }
              >
                <Trash2 size={14} aria-hidden="true" /> {t("documentInspector.deleteDocument")}</Menu.Item>
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </div>
        <Tabs.List className="tabs" aria-label={t("documentInspector.documentTabs")}>
          {[
            "preview",
            ...(matched ? ["evidence"] : []),
            "history",
            "details",
          ].map((tab) => (
            <Tabs.Trigger key={tab} value={tab}>
              {tab === "history" ? (
                <VersionsIcon size={16} />
              ) : tab === "preview" ? (
                <FileText size={16} />
              ) : tab === "evidence" ? (
                <EvidenceIcon size={16} />
              ) : (
                <Info className="tab-icon" size={16} aria-hidden="true" />
              )}
              {tab === "history"
                ? t("documentInspector.versions")
                : tab === "preview"
                  ? t("documentInspector.document")
                  : tab === "evidence"
                    ? t("documentInspector.evidence")
                    : t("documentInspector.details")}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="reader-tool-slot" ref={setToolSlot} />
        </div>
        <div className="inspector-content" ref={readingContent}>
          {/* The original is pinned by ID/version and does not depend on links or metadata. */}
          <Tabs.Content value="preview">
            {detail && isImage(doc.filename, doc.mime_type) && (
              <ImageDescription
                doc={doc}
                current={!historical}
                onSaved={(saved) => {
                  setVersion(saved);
                  p.onVersion(saved);
                }}
              />
            )}
            {matched && (
              <section className="search-context" aria-label={t("documentInspector.searchContext")}>
                <small>
                  {version} · {t("documentInspector.retrievedPassages")}
                </small>
                <details className="result-explanation">
                  <summary>{t("documentInspector.whyThisResult")}</summary>
                  <p>
                    {t("documentInspector.searchReturnedPassages", { count: rows.length })}
                  </p>
                </details>
                <button onClick={() => setTab("evidence")}>
                  {t("documentInspector.viewEvidence")}</button>
              </section>
            )}
            {!historical && !p.hidden && !!host.ruleActions?.length && (host.isRulesFile ?? defaultIsRulesFile)(doc) && (
              <RulesList key={"rules:" + doc.document_id + ":" + doc.version} doc={doc} actions={host.ruleActions} />
            )}
            {renderPreview && (
              <Preview
                key={doc.document_id + ":" + doc.version}
                libraryId={p.libraryId}
                active={!p.hidden}
                toolSlot={toolSlot}
                doc={doc}
              />
            )}
            {historical && detail && (
              <p className="notice">
                {t("documentInspector.original")}{" "}{version}{t("documentInspector.currentOrganizationIsNot")}<button
                  onClick={() => {
                    setVersion(detail.current_version);
                    p.onVersion(detail.current_version);
                  }}
                >
                  {t("documentInspector.backToCurrentVersion")}</button>
              </p>
            )}
          </Tabs.Content>
          {error ? (
            <div role="alert">
              {t("documentInspector.documentDetailsUnavailable")}{" "}{error}
              <button onClick={() => setRetry((n) => n + 1)}>
                {t("documentInspector.retryDetails")}</button>
            </div>
          ) : !detail ? (
            tab !== "preview" ? (
              <p role="status">{t("documentInspector.loadingDocumentDetails")}</p>
            ) : null
          ) : (
            <>
              <Tabs.Content value="evidence">
                {matched && (
                  <section
                    className="why-file"
                    ref={evidenceRef}
                    tabIndex={-1}
                    aria-label={t("documentInspector.searchEvidence")}
                  >
                    <h3>
                      <FileText size={20} />
                      {t("documentInspector.whyThisFile")}{" "}{version}
                    </h3>
                    <p className="secondary">
                      {t("documentInspector.retrievedPassagesFromThisVersion")}
                    </p>
                    {rows.map((e) => (
                      <section key={e.evidence_id}>
                        <h4>
                          {version} · {location(e)}
                        </h4>
                        <EvidencePassage e={e} />
                      </section>
                    ))}
                    <button onClick={() => setTab("preview")}>
                      {t("documentInspector.returnToOriginal")}</button>
                  </section>
                )}
              </Tabs.Content>
              <Tabs.Content value="history">
                <h3>{t("documentInspector.everySavedVersion")}</h3>
                <p className="secondary">
                  {t("documentInspector.chooseAVersionToPin")}</p>
                {(history?.versions || [doc]).map((v) => (
                  <div className="version-entry" key={v.version}>
                    <button
                      className={
                        "version-row " +
                        (version === v.version ? "selected" : "")
                      }
                      onClick={() => {
                        setVersion(v.version);
                        p.onVersion(v.version);
                        setTab("preview");
                      }}
                    >
                      <strong>
                        {v.version}
                        {v.version === detail.current_version
                          ? t("documentInspector.current")
                          : ""}
                      </strong>
                      <span>
                        {new Date(v.created_at || "").toLocaleString()}
                      </span>
                      <small>
                        {v.filename} · {v.size?.toLocaleString()} {t("documentInspector.bytes")}</small>
                    </button>
                    <WrittenBy record={v} />
                  </div>
                ))}
                {history?.has_more && (
                  <button
                    disabled={historyBusy}
                    onClick={() => void loadHistory(true)}
                  >
                    {t("documentInspector.loadOlderVersions")}</button>
                )}
              </Tabs.Content>
              <Tabs.Content value="details">
                <h3>{t("documentInspector.fileDetails")}</h3>
                {detail.indexing_error && (
                  <p className="secondary">{detail.indexing_error}</p>
                )}
                <dl className="document-details">
                  <dt>{t("documentInspector.originalFilename")}</dt>
                  <dd>{doc.filename}</dd>
                  <dt>{t("documentInspector.type")}</dt>
                  <dd>{doc.mime_type}</dd>
                  <dt>{t("documentInspector.size")}</dt>
                  <dd>{doc.size?.toLocaleString() ?? "—"} {t("documentInspector.bytes")}</dd>
                  <dt>{t("documentInspector.version")}</dt>
                  <dd>
                    {version}
                    {historical ? t("documentInspector.historical") : t("documentInspector.current")}
                  </dd>
                  <dt>{t("documentInspector.saved")}</dt>
                  <dd>
                    {doc.created_at
                      ? new Date(doc.created_at).toLocaleString()
                      : "—"}
                  </dd>
                  {!historical && (
                    <>
                      <dt>{t("documentInspector.folder")}</dt>
                      <dd>{paths.label(detail.organization?.folder || "") || t("documentInspector.unfiled")}</dd>
                      <dt>{t("documentInspector.topics")}</dt>
                      <dd>{detail.organization?.groups?.join(", ") || "—"}</dd>
                    </>
                  )}
                  <dt>{t("documentInspector.processing")}</dt>
                  <dd>
                    {historical
                      ? t("documentInspector.historicalOriginal")
                      : indexingLabel(detail.organization?.status)}
                  </dd>
                  <dt>{t("documentInspector.organization")}</dt>
                  <dd>
                    {historical
                      ? t("documentInspector.organizationNotRecordedForThis")
                      : detail.organization?.organization_status === "manual"
                        ? t("documentInspector.placedByYou")
                        : t("documentInspector.notPlacedInAFolder")}
                  </dd>
                </dl>
                <OrganizationHistory
                  key={doc.document_id}
                  documentId={doc.document_id}
                />
              </Tabs.Content>
            </>
          )}
        </div>
      </Tabs.Root>
      <footer className="inspector-footer">
        <label className="version-select">
          <select
            aria-label={t("documentInspector.previewVersion")}
            onFocus={() => setHistoryOpen(true)}
            value={version}
            onChange={(e) => {
              setVersion(e.target.value);
              p.onVersion(e.target.value);
            }}
          >
            {(history?.versions.some((v) => v.version === doc.version)
              ? history.versions
              : [doc, ...(history?.versions || [])]
            ).map((v) => (
              <option key={v.version} value={v.version}>
                {v.version}
                {v.version === (detail?.current_version || p.doc.version)
                  ? t("documentInspector.current")
                  : ""}
              </option>
            ))}
          </select>
        </label>
        {history?.has_more && historyOpen && (
          <button disabled={historyBusy} onClick={() => void loadHistory(true)}>
            {t("documentInspector.olderVersions")}</button>
        )}
        <div>
          <button className="open-file" title={t("documentInspector.previewTheOriginalFile")} onClick={() => p.onOpen(true)}>
            <ExternalLink size={18} />
            {t("documentInspector.openFile")}</button>
          <a
            className="button icon"
            aria-label={t("documentInspector.downloadVersion", { version })}
            title={t("documentInspector.downloadTheOriginalVersion", { version })}
            href={fileUrl(doc, true)}
            onClick={(e) => {
              e.preventDefault();
              void downloadOriginal(doc);
            }}
          >
            <Download size={20} />
          </a>
        </div>
      </footer>
      <Dialog.Root open={p.open} onOpenChange={p.onOpen}>
        <Dialog.Portal container={portalContainer}>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className="preview-dialog"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              p.onPreviewClose();
            }}
          >
            <Dialog.Title>
              {doc.filename} · {version}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              {t("documentInspector.originalFilePreviewOfThe")}</Dialog.Description>
            <Dialog.Close
              className="icon preview-close"
              aria-label={t("documentInspector.closeFilePreview")}
            >
              <X />
            </Dialog.Close>
            <Preview key={doc.document_id + ":" + doc.version} doc={doc} />
            <a
              className="button"
              href={fileUrl(doc, true)}
              onClick={(e) => {
                e.preventDefault();
                void downloadOriginal(doc);
              }}
            >
              <Download size={18} />
              {t("documentInspector.download")}{" "}{version}
            </a>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </aside>
  );
}
