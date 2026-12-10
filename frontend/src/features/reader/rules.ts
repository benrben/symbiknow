/** One bullet of a rules file: "- 2026-11-28: The last line is a question. <!-- brain: by=person; job=6f1c -->". */
export type RuleLine = { text: string; date: string; by: string; job: string };

const LINE = /^\s*-\s+(?:(\d{4}-\d{2}-\d{2}):\s*)?(.+?)\s*$/;
const MARK = /\s*<!--\s*brain:\s*(.*?)\s*-->\s*$/;
const ANY_COMMENT = /\s*<!--.*?-->\s*$/;

/** A name from a marker: anything that could carry markup or another field (< > ;) is dropped, and "unknown" says nothing. */
function cleanName(value: string | undefined): string {
  const name = (value || "").trim();
  return !name || /[<>;]/.test(name) || name.toLowerCase() === "unknown" ? "" : name;
}

/** The rule lines in a rules file's text. Anything that is not a bullet (headings, prose) is left out. */
export function parseRuleLines(text: string): RuleLine[] {
  const out: RuleLine[] = [];
  for (const raw of (text || "").split(/\r?\n/)) {
    const found = LINE.exec(raw);
    if (!found) continue;
    let body = found[2];
    const fields: Record<string, string> = {};
    const mark = MARK.exec(body);
    if (mark)
      for (const part of mark[1].split(";")) {
        const at = part.indexOf("=");
        if (at > 0) fields[part.slice(0, at).trim()] = part.slice(at + 1).trim();
      }
    body = body.replace(ANY_COMMENT, "").trim();
    if (body) out.push({ text: body, date: found[1] || "", by: cleanName(fields.by), job: cleanName(fields.job) });
  }
  return out;
}
