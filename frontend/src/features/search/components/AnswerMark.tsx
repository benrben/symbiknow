import { CircleCheck } from "lucide-react";
import type { Doc } from "../../../shared/api/client";

/** A small mark on a result whose best passage answers the question. Related results show nothing. */
export function AnswerMark({ doc, onEvidence }: { doc: Doc; onEvidence?: () => void }) {
  if (doc.answer_check?.status !== "answers") return null;
  return (
    <span
      className="answer-mark"
      role={onEvidence ? "button" : undefined}
      tabIndex={onEvidence ? 0 : undefined}
      aria-label={onEvidence ? `Answers the question: view the passage in ${doc.filename}` : undefined}
      onClick={
        onEvidence
          ? (e) => {
              e.stopPropagation();
              onEvidence();
            }
          : undefined
      }
      onKeyDown={
        onEvidence
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onEvidence();
              }
            }
          : undefined
      }
    >
      <CircleCheck size={14} aria-hidden="true" />
      <span className="answer-mark-label">Answers the question</span>
    </span>
  );
}
