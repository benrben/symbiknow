// Where a PDF passage sits on its page. Docling saves one box per item of a passage (paragraph, table, list
// item) in PDF points; the page renderer reports the page size in the same units. The reader draws each box
// as a share of the page, so the image's own scale never matters. No box, no drawing: never a guess.
type Box = { l: number; t: number; r: number; b: number; coord_origin?: string };
type Located = { page_no?: number; bbox?: Box };
export type PageBox = { left: number; top: number; width: number; height: number };

const finite = (...values: unknown[]) =>
  values.every((v) => typeof v === "number" && Number.isFinite(v));

/** The first page that has a box for this passage, or undefined. */
export function evidencePage(pages: Located[] | undefined) {
  return (pages || []).find((p) => p.bbox && Number.isInteger(p.page_no) && p.page_no! > 0)?.page_no;
}

/** The passage's boxes on one page, as percentages of the page (left/top from the top-left corner). */
export function evidenceBoxes(
  pages: Located[] | undefined,
  page: number,
  size: { width: number; height: number } | undefined,
): PageBox[] {
  if (!size || !finite(size.width, size.height) || size.width <= 0 || size.height <= 0) return [];
  const out: PageBox[] = [];
  for (const p of pages || []) {
    const b = p.bbox;
    if (p.page_no !== page || !b || !finite(b.l, b.t, b.r, b.b)) continue;
    const bottomLeft = (b.coord_origin || "BOTTOMLEFT").toUpperCase() !== "TOPLEFT";
    const top = bottomLeft ? size.height - Math.max(b.t, b.b) : Math.min(b.t, b.b);
    const bottom = bottomLeft ? size.height - Math.min(b.t, b.b) : Math.max(b.t, b.b);
    const left = Math.max(0, Math.min(b.l, b.r));
    const right = Math.min(size.width, Math.max(b.l, b.r));
    const y0 = Math.max(0, top);
    const y1 = Math.min(size.height, bottom);
    if (right <= left || y1 <= y0) continue;
    out.push({
      left: (100 * left) / size.width,
      top: (100 * y0) / size.height,
      width: (100 * (right - left)) / size.width,
      height: (100 * (y1 - y0)) / size.height,
    });
  }
  return out;
}

/** "612 792" (the X-PDF-Page-Size header) -> page size in points. */
export function pageSize(header: string | null) {
  const [width, height] = (header || "").trim().split(/\s+/).map(Number);
  return finite(width, height) && width > 0 && height > 0 ? { width, height } : undefined;
}
