import { useEffect, useRef, useState } from "react";
import { searchEvidence } from "../../search/evidence";
import Marked from "../../search/components/Marked";
import Markdown from "../../reader/components/Markdown";
import { browseExcerpt } from "../presentation";
import { api, kind, fileUrl, useDataRevision, type Doc, type CardPreview } from "../../../shared/api/client";
import { Image as ImageIcon } from "lucide-react";
import { DocumentIcon as FileText } from "../../../shared/components/KnowledgeIcons";
import { useT, kindWord } from "../../../shared/words";
export default function ContentCard({
  doc,
  search = false,
  highlight,
  compactPreview = false,
}: {
  doc: Doc;
  search?: boolean;
  /** Marks the matched words in a search result's lines. */
  highlight?: RegExp;
  compactPreview?: boolean;
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<{ line?: number; text: string }[]>([]);
  const [visible, setVisible] = useState(false),
    [text, setText] = useState(""),
    [heading, setHeading] = useState(""),
    [failed, setFailed] = useState(false),
    [pending, setPending] = useState(true);
  const isImage = kind(doc) === "Image";
  const revision = useDataRevision();
  const k = kind(doc),
    key = JSON.stringify([doc.document_id, doc.version, k === "Image" ? "" : revision]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        setVisible(entries.some((e) => e.isIntersecting));
      },
      { rootMargin: "150px" },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [doc.document_id, doc.version]);
  useEffect(() => {
    if (!visible && !(search && doc.evidence)) return;
    setFailed(false);
    setLines([]);
    setText("");
    setHeading("");
    setPending(true);
    const c = new AbortController();
    if (k === "Image" && !(search && doc.evidence)) {
      // The brain keeps the picture itself: the card shows it, nothing is rendered or fetched twice.
      setPending(false);
      return;
    }
    if (search && doc.evidence) {
      // A hit shows the line that matched (and its number), not a guess at what the file is about.
      const rows = searchEvidence(doc).filter((e) => e.match_text || e.text);
      setLines(rows.slice(0, 2).map((e) => ({ line: e.line_number, text: (e.match_text || e.text).trim().slice(0, 360) })));
      setPending(false);
      return;
    }
    api<CardPreview>(
      `card?id=${encodeURIComponent(doc.document_id)}&version=${doc.version}`,
      undefined,
      c.signal,
    )
      .then((r) => {
        if (c.signal.aborted) return;
        const preview = browseExcerpt(r.evidence);
        setText(preview.text);
        setHeading(preview.heading);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setFailed(true);
      })
      .finally(() => {
        if (!c.signal.aborted) setPending(false);
      });
    return () => c.abort();
  }, [
    key,
    visible,
    search,
    doc.evidence,
    compactPreview,
    k,
  ]);
  return (
    <div
      ref={ref}
      className={`content-card nodrag nowheel preview-${k.toLowerCase()}`}
      aria-label={t("contentCard.kindPreview", { kind: kindWord(t, k) })}
    >
      {visible && !pending && !failed && isImage && !lines.length ? (
        <img
          loading="lazy"
          alt={doc.filename}
          src={fileUrl(doc)}
          onError={() => setFailed(true)}
        />
      ) : lines.length ? (
        <div className="card-prose">
          {lines.map((l, i) => (
            <p key={i}>
              {l.line ? <small>{t("contentCard.lineNumber", { line: l.line })}{" "}</small> : null}
              <Marked text={l.text} pattern={highlight} />
            </p>
          ))}
        </div>
      ) : text ? (
        <div className="card-prose">
          {heading && !compactPreview && <h2>{heading}</h2>}
          <Markdown
            components={{
              img: () => null,
              a: ({ children }) => <span>{children}</span>,
            }}
          >
            {(heading && text.startsWith(heading)
              ? text.slice(heading.length).trim()
              : text
            ).slice(0, 1200)}
          </Markdown>
        </div>
      ) : (
        <div className="card-placeholder">
          {k === "Image" ? <ImageIcon size={18} /> : <FileText size={18} />}
          <span>
            {pending
              ? t("contentCard.loadingPreview")
              : failed
                ? t("contentCard.previewUnavailableOpenOrDownload")
                : t("contentCard.kindOpenOrDownload", { kind: kindWord(t, k) })}
          </span>
        </div>
      )}
    </div>
  );
}
