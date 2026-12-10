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
import PdfPreview, { type PdfFocus } from "./PdfPreview";
import { evidencePage } from "../pageBoxes";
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
  ChevronRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  VersionsIcon,
  EvidenceIcon,
  DocumentIcon as FileText,
  ConnectionsIcon as Link2,
} from "../../../shared/components/KnowledgeIcons";
import DocumentNotes from "../../notes/DocumentNotes";
import {
  api,
  title,
  kind,
  fileUrl,
  location,
  indexingLabel,
  isImage,
  linkKey,
  type Doc,
  type Detail,
  type Link,
  type Evidence,
  type CardPreview,
  useDataRevision,
} from "../../../shared/api/client";
import { contextualTitle } from "../../library/presentation";
import { searchEvidence, passagePreview } from "../../search/evidence";
import { AnswerMark } from "../../search/components/AnswerMark";
import ConnectionProvenance from "../../connections/components/ConnectionProvenance";
import OrganizationHistory from "../../organization/components/OrganizationHistory";
import FactChanges from "./FactChanges";
import ImageDescription from "./ImageDescription";
import { readPreview } from "../preview";
import { useT, kindWord } from "../../../shared/words";
import { usePortalContainer } from "../../../shared/root";
import { useCssValues } from "../../../shared/root";
import { useFeatures } from "../../../shared/features";
import { WrittenBy } from "../../brain/WrittenBy";
import ImagineCheck from "../../brain/ImagineCheck";

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function namedValue(value: unknown, field = "name"): string | undefined {
  if (typeof value === "string" && value.trim()) return value;
  const row = record(value);
  const label = row?.[field];
  return typeof label === "string" && label.trim() ? label : undefined;
}

export function Preview({
  doc,
  highlights = [],
  pdfFocus,
  libraryId,
  active = true,
  toolSlot,
}: {
  doc: Doc;
  highlights?: string[];
  // A PDF opens on this passage's page with its place marked.
  pdfFocus?: PdfFocus;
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
  const [table, setTable] = useState<string[][]>();
  const [imageUrl, setImageUrl] = useState("");
  useEffect(
    () => () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    },
    [imageUrl],
  );
  const { theme } = useAppearance();
  const previewColors = useCssValues(["--preview-font", "--preview-ink", "--preview-surface"]);
  const preview = { font: previewColors["--preview-font"], ink: previewColors["--preview-ink"], surface: previewColors["--preview-surface"] };
  const k = kind(doc);
  // Original bytes are immutable at a pinned version. Only extracted card
  // previews need another read when the evidence/index revision changes.
  const extractionRevision = k === "CSV" || k === "Word" ? visibleRevision : "";
  useEffect(() => {
    setText("");
    setTable(undefined);
    setImageUrl("");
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
    } else if (k === "CSV" || k === "Word") {
      api<CardPreview>(
        `card?id=${encodeURIComponent(doc.document_id)}&version=${encodeURIComponent(doc.version)}`,
        undefined,
        c.signal,
      )
        .then((result) => {
          if (c.signal.aborted) return;
          setTable(result.table);
          setText(result.evidence.map((e) => e.text).join("\n\n"));
        })
        .catch((e) => {
          if (!c.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!c.signal.aborted) setLoading(false);
        });
    } else if (k === "Image") {
      readPreview(fileUrl(doc), c.signal)
        .then((response) => response.blob())
        .then((blob) => {
          if (!c.signal.aborted) setImageUrl(URL.createObjectURL(blob));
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
  if (error && k !== "PDF")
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
        src={imageUrl}
        alt={doc.filename}
        onError={() => setError(t("documentInspector.imagePreviewFailed"))}
      />
    );
  if (k === "PDF")
    return <PdfPreview key={doc.document_id + ":" + doc.version} doc={doc} focus={pdfFocus} />;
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
            highlights={highlights}
            components={{
              p: ({ children }) => {
                const text = typeof children === "string" ? children : "";
                return (
                  <p>
                    {text.length > 12 &&
                    highlights.some((e) => e.includes(text)) ? (
                      <mark>{children}</mark>
                    ) : (
                      children
                    )}
                  </p>
                );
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
  if (k === "Text")
    return (
      <div className="document-text-preview">
        <ReaderTools
          content={proseRef}
          ready={!loading}
          identity={doc.document_id + ":" + doc.version}
          libraryId={libraryId}
        />
        <div ref={proseRef}>
          <pre className="text-preview">{text}</pre>
        </div>
      </div>
    );
  if (table?.length)
    return (
      <div className="preview-table-wrap">
        <p className="extracted-preview-label">
          {t("documentInspector.previewFirst")}{" "}{table.length - 1} {t("documentInspector.dataRowsUpTo6")}</p>
        <table className="card-table">
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                {row.map((cell, n) =>
                  i === 0 ? <th key={n}>{cell}</th> : <td key={n}>{cell}</td>,
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (k === "Word" && text)
    return (
      <div className="prose">
        <p className="extracted-preview-label">
          {t("documentInspector.extractedContentPreviewDownloadFor")}</p>
        <Markdown
          components={{
            img: () => null,
            a: ({ children }) => <span>{children}</span>,
          }}
        >
          {text}
        </Markdown>
      </div>
    );
  return (
    <p className="secondary">
      {t("documentInspector.thisFormatHasNoBrowser")}</p>
  );
}
export function EvidencePassage({
  e,
  highlight = false,
  onShowPage,
}: {
  e: Evidence;
  highlight?: boolean;
  // PDF only: open the page and mark where this passage is.
  onShowPage?: (e: Evidence) => void;
}) {
  const t = useT();
  const boxPage = onShowPage ? evidencePage(e.provenance.pages) : undefined;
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
      {boxPage && (
        <button className="show-on-page" onClick={() => onShowPage?.(e)}>
          {t("documentInspector.showOnPage", { page: boxPage })}
        </button>
      )}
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
  evaluate: boolean;
  unavailable: boolean;
  onClose: () => void;
  onSelect: (d: Doc) => void;
  onUpdate: (d: Doc) => void;
  onDelete: (d: Doc) => void;
  open: boolean;
  onOpen: (v: boolean) => void;
  onPreviewClose: () => void;
  link?: Link;
  visibleIds?: string[];
  onLink: (l: Link) => void;
}) {
  const t = useT();
  const paths = usePathLabels();
  const host = useHost();
  const features = useFeatures();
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
  const [indexRetry, setIndexRetry] = useState<{
    busy: boolean;
    error?: string;
  }>({ busy: false });
  const indexRetryGeneration = useRef(0);
  useEffect(() => {
    setIndexRetry({ busy: false });
    return () => {
      indexRetryGeneration.current++;
    };
  }, [p.doc.document_id, version]);
  const [linkDetail, setLinkDetail] = useState<{
    source: Evidence[];
    target: Evidence[];
    link: Link;
  }>();
  const [linkError, setLinkError] = useState("");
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
      "document?id=" +
        p.doc.document_id +
        "&version=" +
        version +
        "&section=" +
        (["details", "connections", "evidence"].includes(tab)
          ? "details"
          : "summary"),
      undefined,
      c.signal,
    )
      .then((r) => {
        if (!c.signal.aborted) {
          setDetail(r);
          // Older compatible servers may already include the version list.
          if (r.versions.length > 1)
            setHistory({
              versions: [...r.versions].reverse(),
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
    ["details", "connections", "evidence"].includes(tab),
    p.hidden,
  ]);
  useEffect(() => {
    setLinkDetail(undefined);
    setLinkError("");
    if (!p.link || p.hidden) return;
    setTab("connections");
    const l = p.link,
      c = new AbortController();
    api<{ source: Evidence[]; target: Evidence[]; link: Link }>(
      `link?id=${l.source_document_id}&version=${l.source_version}&target=${l.document_id}&target_version=${l.version}&source_chunk=${encodeURIComponent(l.source_chunk_id)}&target_chunk=${encodeURIComponent(l.target_chunk_id)}`,
      undefined,
      c.signal,
    )
      .then(setLinkDetail)
      .catch((e) => {
        if (e.name !== "AbortError") setLinkError(e.message);
      });
    return () => c.abort();
  }, [p.link, p.hidden]);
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
  const rows = matched ? searchEvidence(matched, p.evaluate) : [];
  // A PDF opened from a search starts on the best passage's page; "Show on page" picks another passage.
  const [pageFocus, setPageFocus] = useState<PdfFocus & { identity: string }>();
  const pdfFocus =
    kind(doc) !== "PDF"
      ? undefined
      : pageFocus?.identity === previewIdentity
        ? pageFocus
        : rows[0]
          ? { key: "search:" + rows[0].evidence.evidence_id, evidence: rows[0].evidence }
          : undefined;
  const showOnPage =
    kind(doc) === "PDF" && !historical
      ? (e: Evidence) => {
          setPageFocus({ identity: previewIdentity, key: e.evidence_id + ":" + Date.now(), evidence: e });
          setTab("preview");
        }
      : undefined;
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
            ...(features.connections ? ["connections"] : []),
            "details",
          ].map((tab) => (
            <Tabs.Trigger key={tab} value={tab}>
              {tab === "history" ? (
                <VersionsIcon size={16} />
              ) : tab === "preview" ? (
                <FileText size={16} />
              ) : tab === "evidence" ? (
                <EvidenceIcon size={16} />
              ) : tab === "connections" ? (
                <Link2 size={16} />
              ) : (
                <Info className="tab-icon" size={16} aria-hidden="true" />
              )}
              {tab === "history"
                ? t("documentInspector.versions")
                : tab === "preview"
                  ? t("documentInspector.document")
                  : tab === "evidence"
                    ? t("documentInspector.evidence")
                    : tab === "connections"
                      ? t("documentInspector.connections")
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
            {features.imagine && !historical && detail && ["Text", "Markdown", "HTML", "CSV", "Word"].includes(kind(doc)) && (
              <ImagineCheck
                selection={() => window.getSelection()?.toString() ?? ""}
                onOpen={(ref) => {
                  const query = new URLSearchParams({ id: ref.document_id, section: "summary" });
                  if (ref.version) query.set("version", ref.version);
                  void api<{ document: Doc }>("document?" + query).then((found) => p.onSelect(found.document), () => undefined);
                }}
              />
            )}
            {matched && (
              <section className="search-context" aria-label={t("documentInspector.searchContext")}>
                {p.evaluate && <AnswerMark doc={matched} />}
                <small>
                  {version} ·{" "}
                  {p.evaluate && matched.answer_check
                    ? matched.answer_check.status === "answers"
                      ? t("documentInspector.thisFileHasTheAnswer")
                      : t("documentInspector.relatedToTheQuestion")
                    : t("documentInspector.retrievedPassages")}
                  {p.evaluate && p.unavailable ? t("documentInspector.answerCheckingUnavailable") : ""}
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
            {!historical && !p.hidden && (
              <DocumentNotes doc={doc} onOpenFile={p.onSelect} />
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
                pdfFocus={historical ? undefined : pdfFocus}
                highlights={
                  p.evaluate && !historical && matched?.answer_check?.status === "answers"
                    ? matched.evidence
                        ?.filter((e) => e.evidence_id === matched.answer_check?.evidence_id)
                        .map((e) => e.text)
                    : []
                }
              />
            )}
            {historical && detail && (
              <p className="notice">
                {t("documentInspector.original")}{" "}{version}{t("documentInspector.currentOrganizationAndLinksAre")}<button
                  onClick={() => {
                    setVersion(detail.current_version);
                    p.onVersion(detail.current_version);
                  }}
                >
                  {t("documentInspector.backToCurrentVersion")}</button>
              </p>
            )}
            {features.connections && !historical && detail && !!detail.connections.length && (
              <section className="connected-files">
                <h3>{t("documentInspector.relatedDocuments")}</h3>
                {detail.connections.slice(0, 5).map((l) => (
                  <button key={linkKey(l)} onClick={() => p.onLink(l)}>
                    <FileText size={22} />
                    <span>
                      <strong>
                        {(l.source_document_id === doc.document_id
                          ? l.target_filename
                          : l.source_filename
                        ).replace(/\.[^.]+$/, "")}
                      </strong>
                      <small>
                        {l.relation}
                        {["supports", "contradicts"].includes(l.relation)
                          ? l.source_document_id === doc.document_id
                            ? t("documentInspector.outgoing")
                            : t("documentInspector.incoming")
                          : ""}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
                <button
                  className="link-button"
                  onClick={() => setTab("connections")}
                >
                  {t("documentInspector.whyLinked")}</button>
              </section>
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
                    {p.evaluate && <AnswerMark doc={matched} />}
                    <p className="secondary">
                      {p.evaluate && matched.answer_check
                        ? matched.answer_check.status === "answers"
                          ? t("documentInspector.theHighlightedPassageAnswersThe")
                          : t("documentInspector.thesePassagesAreRelatedTo")
                        : t("documentInspector.retrievedPassagesFromThisVersion")}
                    </p>
                    {rows
                      .filter((r, i) => r.priority < 3 || i === 0)
                      .map((r) => (
                        <section key={r.evidence.evidence_id}>
                          <h4>
                            {r.role} · {version} · {location(r.evidence)}
                          </h4>
                          <EvidencePassage
                            e={r.evidence}
                            highlight={r.priority === 0}
                            onShowPage={showOnPage}
                          />
                        </section>
                      ))}
                    {rows.filter((r, i) => r.priority === 3 && i > 0).length >
                      0 && (
                      <details>
                        <summary>{t("documentInspector.otherRetrievedPassages")}</summary>
                        {rows
                          .filter((r, i) => r.priority === 3 && i > 0)
                          .map((r) => (
                            <EvidencePassage
                              key={r.evidence.evidence_id}
                              e={r.evidence}
                              onShowPage={showOnPage}
                            />
                          ))}
                      </details>
                    )}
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
                    {v.fact_changes && (
                      <FactChanges
                        documentId={p.doc.document_id}
                        version={v.version}
                        counts={v.fact_changes}
                      />
                    )}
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
                {indexRetry.error && (
                  <p role="alert">{t("documentInspector.indexingRetryFailed")}{" "}{indexRetry.error}</p>
                )}
                {detail.organization?.status === "failed" && (
                  <button
                    disabled={indexRetry.busy}
                    onClick={async () => {
                      if (indexRetry.busy) return;
                      const generation = ++indexRetryGeneration.current;
                      setIndexRetry({ busy: true });
                      try {
                        await api("retry-index", {
                          document_id: doc.document_id,
                          expected_version: doc.version,
                        });
                        if (generation === indexRetryGeneration.current) {
                          setIndexRetry({ busy: false });
                          setRetry((n) => n + 1);
                        }
                      } catch (error) {
                        if (generation === indexRetryGeneration.current)
                          setIndexRetry({
                            busy: false,
                            error: (error as Error).message,
                          });
                      }
                    }}
                  >
                    {indexRetry.busy ? t("documentInspector.retryingIndexing") : t("documentInspector.retryIndexing")}
                  </button>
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
                      <dt>{t("documentInspector.project")}</dt>
                      <dd>
                        {namedValue(
                          detail.organization_review?.effective_owner,
                        ) ||
                          namedValue(
                            detail.organization_review?.canonical_project,
                          ) ||
                          t("documentInspector.unassigned")}
                      </dd>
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
                      : detail.organization_review?.origin === "manual"
                        ? t("documentInspector.placedByYou")
                        : detail.organization?.organization_status ===
                            "not_evaluated"
                          ? t("documentInspector.notPlacedInAFolder")
                          : detail.organization?.organization_status ===
                              "evaluated"
                            ? t("documentInspector.placedEarlier")
                            : detail.organization?.organization_status ||
                              t("documentInspector.notPlacedInAFolder")}
                  </dd>
                </dl>
                <OrganizationHistory
                  key={doc.document_id}
                  documentId={doc.document_id}
                />
                {!historical && (
                  <details className="why-here">
                    <summary>{t("documentInspector.whyThisFolder")}</summary>
                    <p className="secondary">
                      {detail.organization_review?.origin === "manual"
                        ? t("documentInspector.youPlacedThisFileIn")
                        : typeof detail.organization_review
                              ?.organization_reason === "string"
                          ? detail.organization_review.organization_reason
                          : t("documentInspector.thisFolderWasSetEarlier")}
                    </p>
                    {namedValue(
                      detail.organization_review?.effective_owner,
                    ) && (
                      <p>
                        {t("documentInspector.effectiveProject")}{" "}
                        {namedValue(
                          detail.organization_review?.effective_owner,
                        )}
                      </p>
                    )}
                    {namedValue(
                      detail.organization_review?.automatic_owner_suggestion,
                    ) && (
                      <p>
                        {t("documentInspector.automaticProjectSuggestion")}{" "}
                        {namedValue(
                          detail.organization_review
                            ?.automatic_owner_suggestion,
                        )}
                      </p>
                    )}
                    {Object.prototype.hasOwnProperty.call(
                      detail.organization_review || {},
                      "manual_folder_override",
                    ) && (
                      <p>
                        {t("documentInspector.manualFolderPlacement")}{" "}
                        {namedValue(
                          detail.organization_review?.manual_folder_override,
                          "folder",
                        ) || t("documentInspector.noneRecorded")}
                      </p>
                    )}
                    {Array.isArray(
                      detail.organization_review?.correction_provenance,
                    ) &&
                      (() => {
                        const provenance = detail.organization_review
                          .correction_provenance as unknown[];
                        const reason = [...provenance]
                          .reverse()
                          .map((item) => record(item)?.reason)
                          .find(
                            (item): item is string =>
                              typeof item === "string" && !!item.trim(),
                          );
                        return reason ? (
                          <p>{t("documentInspector.projectCorrectionReason")}{" "}{reason}</p>
                        ) : null;
                      })()}
                    {typeof detail.organization_review?.project_scope ===
                      "string" && (
                      <p>
                        {t("documentInspector.projectScope")}{" "}
                        {detail.organization_review.project_scope ||
                          t("documentInspector.unspecified")}
                      </p>
                    )}
                    {detail.evidence
                      .filter(
                        (e) =>
                          !Array.isArray(
                            detail.organization_review?.evidence_ids,
                          ) ||
                          detail.organization_review.evidence_ids.includes(
                            e.evidence_id,
                          ),
                      )
                      .slice(0, 3)
                      .map((e) => (
                        <EvidencePassage key={e.evidence_id} e={e} onShowPage={showOnPage} />
                      ))}
                  </details>
                )}
              </Tabs.Content>
              <Tabs.Content value="connections">
                <h3>{t("documentInspector.documentConnections")}</h3>
                {historical ? (
                  <p className="secondary">
                    {t("documentInspector.currentLinksAreNotHistorical")}</p>
                ) : (
                  <>
                    {!detail.connections.length && (
                      <p className="secondary">
                        {t("documentInspector.noValidatedConnectionsForThis")}</p>
                    )}
                    {detail.connections.map((l) => (
                      <button
                        className="connection-row"
                        key={linkKey(l)}
                        onClick={() => p.onLink(l)}
                      >
                        <Link2 size={18} />
                        <span>
                          <strong>
                            {l.source_filename}{" "}
                            {["supports", "contradicts"].includes(l.relation)
                              ? "→"
                              : t("documentInspector.and")}{" "}
                            {l.target_filename}
                          </strong>
                          <small>
                            {l.relation} · {l.source_version} / {l.version}
                          </small>
                        </span>
                      </button>
                    ))}
                    {p.link && (
                      <section className="link-evidence">
                        <h3>
                          {p.link.relation[0].toUpperCase() +
                            p.link.relation.slice(1)}
                        </h3>
                        <p className="secondary">
                          {p.link.source_filename} ({p.link.source_version}){" "}
                          {["supports", "contradicts"].includes(p.link.relation)
                            ? "→"
                            : t("documentInspector.and")}{" "}
                          {p.link.target_filename} ({p.link.version})
                        </p>
                        {p.visibleIds &&
                          [p.link.source_document_id, p.link.document_id].some(
                            (id) => !p.visibleIds!.includes(id),
                          ) && (
                            <p className="secondary">
                              {t("documentInspector.aLinkedEndpointIsOutside")}</p>
                          )}
                        <ConnectionProvenance
                          link={p.link}
                          showClaims={false}
                        />
                        {linkError ? (
                          <p role="alert">{linkError}</p>
                        ) : !linkDetail ? (
                          <p role="status">{t("documentInspector.loadingSupportingPassages")}</p>
                        ) : (
                          <>
                            {(() => {
                              const extra = p.link?.additional_evidence?.[0];
                              const proof = record(
                                p.link?.proof ?? extra?.proof,
                              );
                              const sourceClaim = namedValue(
                                proof?.source,
                                "text",
                              );
                              const targetClaim = namedValue(
                                proof?.target,
                                "text",
                              );
                              return sourceClaim && targetClaim ? (
                                <details className="link-claim-proof">
                                  <summary>
                                    {extra
                                      ? t("documentInspector.additionalCheckedReference")
                                      : t("documentInspector.claimsUsedForThisConnection")}
                                  </summary>
                                  <p className="secondary">
                                    {t("documentInspector.theConnectionWasCheckedAgainst")}</p>
                                  <p>
                                    <strong>{t("documentInspector.sourceClaim")}</strong>
                                    <br />
                                    {sourceClaim}
                                  </p>
                                  <p>
                                    <strong>{t("documentInspector.targetClaim")}</strong>
                                    <br />
                                    {targetClaim}
                                  </p>
                                </details>
                              ) : null;
                            })()}
                            <h4>{t("documentInspector.sourcePassage")}</h4>
                            {linkDetail.source.map((e) => (
                              <EvidencePassage key={e.evidence_id} e={e} />
                            ))}
                            <h4>{t("documentInspector.targetPassage")}</h4>
                            {linkDetail.target.map((e) => (
                              <EvidencePassage key={e.evidence_id} e={e} />
                            ))}
                            <button
                              className="link-button"
                              onClick={() =>
                                p.onSelect({
                                  document_id:
                                    p.link!.source_document_id ===
                                    doc.document_id
                                      ? p.link!.document_id
                                      : p.link!.source_document_id,
                                  version:
                                    p.link!.source_document_id ===
                                    doc.document_id
                                      ? p.link!.version
                                      : p.link!.source_version,
                                  filename:
                                    p.link!.source_document_id ===
                                    doc.document_id
                                      ? p.link!.target_filename
                                      : p.link!.source_filename,
                                  mime_type: "application/octet-stream",
                                })
                              }
                            >
                              {t("documentInspector.viewConnectedFile")}</button>
                          </>
                        )}
                      </section>
                    )}
                  </>
                )}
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
