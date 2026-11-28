import { Bot, Factory, User, Workflow } from "lucide-react";
import { writtenByOf, type WrittenBy as Written } from "../../shared/api/client";
import { useT } from "../../shared/words";
import "./brain.css";

/**
 * Who wrote this: a Factory, one of its Jobs, an agent, or a person. Draws nothing when the server does not say
 * (older servers, local use), so a screen can always put it next to a version, a note or a search match.
 */
export function WrittenBy({ record, value }: { record?: unknown; value?: Written }) {
  const t = useT();
  const who = value ?? writtenByOf(record);
  if (!who) return null;
  const person = who.person === true ? t("writtenBy.aPerson") : typeof who.person === "string" && who.person ? who.person : "";
  const parts: { icon: typeof Bot; label: string; name: string }[] = [];
  if (who.factory) parts.push({ icon: Factory, label: t("writtenBy.factory"), name: who.factory });
  if (who.job) parts.push({ icon: Workflow, label: t("writtenBy.job"), name: who.job });
  if (who.agent) parts.push({ icon: Bot, label: t("writtenBy.agent"), name: who.agent });
  if (person) parts.push({ icon: User, label: t("writtenBy.person"), name: person });
  if (!parts.length) {
    const fallback = who.actor || who.key || "";
    parts.push({ icon: fallback === "person" ? User : Bot, label: t("writtenBy.writer"), name: fallback === "person" ? t("writtenBy.aPerson") : fallback });
  }
  const text = parts.map((p) => `${p.label}: ${p.name}`).join(" · ");
  return (
    <span className="written-by" title={t("writtenBy.writtenBy", { who: text })}>
      {parts.map(({ icon: Icon, label, name }) => (
        <span className="written-by-part" key={label + name}>
          <Icon size={12} aria-hidden="true" />
          <span className="sr-only">{label}: </span>
          {name}
        </span>
      ))}
    </span>
  );
}
