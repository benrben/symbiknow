import { lazy, Suspense, type ComponentProps } from "react";
import type ReactMarkdown from "react-markdown";
import { useT } from "../../../shared/words";
const Renderer = lazy(() => import("./MarkdownRenderer"));
export default function Markdown(
  props: ComponentProps<typeof ReactMarkdown> & { highlights?: string[] },
) {
  const t = useT();
  return (
    <Suspense
      fallback={
        <span className="secondary" role="status">
          {t("markdown.renderingText")}</span>
      }
    >
      <Renderer {...props} />
    </Suspense>
  );
}
