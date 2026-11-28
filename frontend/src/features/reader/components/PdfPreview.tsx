import { downloadOriginal } from "../../../shared/api/client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { fileUrl, pdfPageUrl, type Doc } from "../../../shared/api/client";
import { readPreview } from "../preview";
import { useT } from "../../../shared/words";

export default function PdfPreview({ doc }: { doc: Doc }) {
  const t = useT();
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState<number>();
  const [preview, setPreview] = useState<{ identity: string; url: string }>();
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
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPreview({ identity, url: objectUrl });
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
      {url && (
        <img
          className="image-preview pdf-page-preview"
          alt={t("pdfPreview.pageOfFile", { page, name: doc.filename })}
          src={url}
          onError={() => setError(t("pdfPreview.pagePreviewUnavailable"))}
        />
      )}
    </div>
  );
}
