import { downloadOriginal } from "../../../shared/api/client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { fileUrl, pdfPageUrl, type Doc, type Evidence } from "../../../shared/api/client";
import { readPreview } from "../preview";
import { evidenceBoxes, evidencePage, pageSize } from "../pageBoxes";
import { useT } from "../../../shared/words";

// focus: a search passage of this file. The reader opens on its page and marks where it is, from the boxes
// Docling saved when the PDF was read. `key` changes when another passage is chosen.
export type PdfFocus = { key: string; evidence: Evidence };

export default function PdfPreview({ doc, focus }: { doc: Doc; focus?: PdfFocus }) {
  const t = useT();
  const focusPages = focus?.evidence.provenance.pages;
  const [page, setPage] = useState(() => evidencePage(focusPages) ?? 1);
  const [pages, setPages] = useState<number>();
  const [preview, setPreview] = useState<{
    identity: string;
    url: string;
    size?: { width: number; height: number };
  }>();
  const firstBox = useRef<HTMLSpanElement>(null);
  const scrolledFor = useRef("");
  useEffect(() => {
    const target = evidencePage(focusPages);
    if (target) setPage(target);
  }, [focus?.key]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const identity = `${doc.document_id}:${doc.version}:${page}`;
  const url = preview?.identity === identity ? preview.url : "";
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    setPreview(undefined);
    setError("");
    setLoading(true);
    readPreview(
      pdfPageUrl(doc, page),
      controller.signal,
    )
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            (await response.json().catch(() => ({}))).error ||
              t("pdfPreview.pageUnavailable"),
          );
        const count = Number(response.headers.get("X-PDF-Page-Count"));
        const size = pageSize(response.headers.get("X-PDF-Page-Size"));
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPreview({ identity, url: objectUrl, size });
        if (Number.isInteger(count) && count > 0) setPages(count);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc.document_id, doc.version, page, identity]);
  const boxes = url ? evidenceBoxes(focusPages, page, preview?.size) : [];
  return (
    <div className="pdf-preview-container">
      <div className="pdf-navigation">
        <button
          className="icon"
          aria-label={t("pdfPreview.previousPdfPage")}
          disabled={page === 1 || loading}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        <span aria-live="polite">
          {t("pdfPreview.page")}{" "}{page}
          {pages ? " " + t("pdfPreview.ofPages", { pages }) : ""}
        </span>
        <button
          className="icon"
          aria-label={t("pdfPreview.nextPdfPage")}
          disabled={!pages || page >= pages || loading}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight size={16} />
        </button>
        <a
          href={fileUrl(doc)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("pdfPreview.openOriginalPdf")}
        >
          <ExternalLink size={15} />
        </a>
      </div>
      {loading && (
        <p className="secondary" role="status">
          {t("pdfPreview.loadingPage")}{" "}{page}…
        </p>
      )}
      {error && (
        <p className="notice" role="status">
          {t("pdfPreview.pdfPagePreviewUnavailable")}{" "}{error}.{" "}
          <a
            href={fileUrl(doc, true)}
            onClick={(e) => {
              e.preventDefault();
              void downloadOriginal(doc);
            }}
          >
            {t("pdfPreview.downloadPdf")}</a>
        </p>
      )}
      {url && boxes.length > 0 && (
        <p className="secondary pdf-evidence-note">{t("pdfPreview.passageMarked")}</p>
      )}
      {url && (
        <div className="pdf-page-frame">
          <img
            className="image-preview pdf-page-preview"
            alt={t("pdfPreview.pageOfFile", { page, name: doc.filename })}
            src={url}
            onError={() => setError(t("pdfPreview.pagePreviewUnavailable"))}
            onLoad={() => {
              // Bring the marked passage into view once per chosen passage, not on every page turn.
              if (focus && boxes.length && scrolledFor.current !== focus.key) {
                scrolledFor.current = focus.key;
                firstBox.current?.scrollIntoView({ block: "center", inline: "nearest" });
              }
            }}
          />
          {boxes.map((b, i) => (
            <span
              key={i}
              ref={i === 0 ? firstBox : undefined}
              className="pdf-evidence-box"
              aria-hidden="true"
              style={{
                left: b.left + "%",
                top: b.top + "%",
                width: b.width + "%",
                height: b.height + "%",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
