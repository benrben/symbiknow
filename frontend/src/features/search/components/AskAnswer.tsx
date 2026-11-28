import { CircleCheck, CircleHelp, CircleDashed } from "lucide-react";
import type { Doc, SearchAnswer } from "../../../shared/api/client";
import { answerSureness, unavailableAnswerMessage } from "../presentation";
import "./ask.css";
import { useT } from "../../../shared/words";

/** The result of Ask: the passage that answers the question, or a plain statement that none did. */
export default function AskAnswer({
  answer,
  matches,
  onOpen,
}: {
  answer: SearchAnswer;
  matches: Doc[];
  onOpen: (doc: Doc, evidenceId?: string) => void;
}) {
  const t = useT();
  if (answer.status === "answered") {
    const doc = matches.find(
      (m) => m.document_id === answer.document_id && m.version === answer.version,
    );
    const passage = doc?.evidence?.find((e) => e.evidence_id === answer.evidence_id);
    const sure = answerSureness(answer.score);
    return (
      <section className="ask-answer" data-state="answered" aria-label={t("askAnswer.answer")}>
        <h2>
          <CircleCheck size={16} aria-hidden="true" /> {t("askAnswer.answerFound")}</h2>
        <p className="ask-source">
          {t("askAnswer.in")}{" "}<strong>{doc?.filename || t("askAnswer.aFileInYourLibrary")}</strong> · {answer.version}
        </p>
        {passage?.text && (
          <blockquote className="ask-passage">
            <mark>{passage.text}</mark>
          </blockquote>
        )}
        <div className="ask-answer-foot">
          {sure && <span className="ask-sure">{sure}</span>}
          {doc && (
            <button type="button" onClick={() => onOpen(doc, answer.evidence_id)}>
              {t("askAnswer.openInReader")}</button>
          )}
        </div>
      </section>
    );
  }
  if (answer.status === "not_found")
    return (
      <section className="ask-answer" data-state="not-found" aria-label={t("askAnswer.answer")}>
        <h2>
          <CircleHelp size={16} aria-hidden="true" /> {t("askAnswer.notFoundInYourFiles")}</h2>
        <p>{t("askAnswer.noPassageInTheFiles")}</p>
      </section>
    );
  if (answer.status === "unavailable") {
    const message = unavailableAnswerMessage();
    return (
      <section className="ask-answer" data-state="unavailable" aria-label={t("askAnswer.answer")}>
        <h2>
          <CircleDashed size={16} aria-hidden="true" /> {message.title}
        </h2>
        <p>{message.body}</p>
        {answer.reason && <p className="ask-reason">{answer.reason}</p>}
      </section>
    );
  }
  return null;
}
