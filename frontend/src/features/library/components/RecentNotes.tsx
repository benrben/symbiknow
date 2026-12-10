import { FileText } from "lucide-react";
import { title, type Doc } from "../../../shared/api/client";
import { usePathLabels, useHost } from "../../../shared/host";
import { useT } from "../../../shared/words";
import { groupNotes } from "../recentGroups";

/** The simple home: the newest notes, one heading for each place they belong to. */
export default function RecentNotes(p: { docs: Doc[]; onOpen: (doc: Doc) => void; selected?: Doc }) {
  const t = useT();
  const paths = usePathLabels();
  const host = useHost();
  const groups = groupNotes(p.docs, host.noteGroup);
  return (
    <div className="recent-notes" role="region" aria-label={t("recentNotes.label")}>
      {groups.map((group) => (
        <section key={group.key} className="recent-group">
          <h2>
            {group.key ? paths.label(group.key) : t("recentNotes.unfiled")}
            <small> {t("recentNotes.count", { count: group.docs.length })}</small>
          </h2>
          <ul>
            {group.docs.map((d) => (
              <li key={d.document_id + ":" + d.version}>
                <button
                  type="button"
                  className="link-button"
                  aria-current={p.selected?.document_id === d.document_id ? "true" : undefined}
                  onClick={() => p.onOpen(d)}
                >
                  <FileText size={14} aria-hidden="true" /> {title(d)}
                </button>
                {d.created_at && (
                  <time dateTime={d.created_at}>
                    {new Date(d.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </time>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
