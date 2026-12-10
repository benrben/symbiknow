import { useEffect, useState } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import { readOriginalText, type Doc } from "../../../shared/api/client";
import type { BrainRule, RuleAction } from "../../../shared/host";
import { usePortalContainer } from "../../../shared/root";
import { useT } from "../../../shared/words";
import { parseRuleLines, type RuleLine } from "../rules";

/** The lines of a rules file as a list, each with the host's actions, and one line saying a rule is a hint, not a lock. */
export default function RulesList(p: { doc: Doc; actions: readonly RuleAction[] }) {
  const [lines, setLines] = useState<RuleLine[]>([]);
  useEffect(() => {
    const c = new AbortController();
    setLines([]);
    readOriginalText(p.doc, c.signal).then((text) => !c.signal.aborted && setLines(parseRuleLines(text)), () => undefined);
    return () => c.abort();
  }, [p.doc.document_id, p.doc.version]);
  return <RuleRows doc={p.doc} lines={lines} actions={p.actions} />;
}

/** The list itself, for lines already read. Nothing shows without lines or without actions. */
export function RuleRows(p: { doc: Doc; lines: RuleLine[]; actions: readonly RuleAction[] }) {
  const t = useT();
  const portal = usePortalContainer();
  const { lines } = p;
  if (!lines.length || !p.actions.length) return null;
  const rule = (line: RuleLine): BrainRule => ({
    ...line,
    document_id: p.doc.document_id,
    version: p.doc.version,
    filename: p.doc.filename,
    folder: p.doc.folder || "",
  });
  return (
    <section className="rules-list" aria-label={t("rules.label")}>
      <h3>{t("rules.title")}</h3>
      <ul>
        {lines.map((line, i) => (
          <li key={i + ":" + line.text}>
            <span>
              {line.text}
              {(line.date || line.by) && (
                <small>{[line.date, line.by && t("rules.by", { name: line.by })].filter(Boolean).join(" · ")}</small>
              )}
            </span>
            <Menu.Root>
              <Menu.Trigger asChild>
                <button type="button" className="icon" aria-label={t("rules.actions")} title={t("rules.actions")}>
                  <MoreHorizontal size={16} aria-hidden="true" />
                </button>
              </Menu.Trigger>
              <Menu.Portal container={portal}>
                <Menu.Content className="menu" align="end">
                  {p.actions.map((action, n) => (
                    <Menu.Item key={n + ":" + action.label} onSelect={() => action.onSelect(rule(line))}>
                      {action.label}
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
          </li>
        ))}
      </ul>
      <p className="secondary rules-hint">{t("rules.hint")}</p>
    </section>
  );
}
