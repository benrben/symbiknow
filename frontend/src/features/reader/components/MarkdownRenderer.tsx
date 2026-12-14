import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Children, type ComponentProps, type ReactNode } from "react";
import { useT } from "../../../shared/words";
// One syntax and resource policy for the reader, Quick Look and bounded cards.
// Raw HTML is ignored; remote images and active links are never rendered.
export default function Markdown({
  components,
  highlights = [],
  ...props
}: ComponentProps<typeof ReactMarkdown> & { highlights?: string[] }) {
  const t = useT();
  const highlighted = (children: ReactNode) =>
    Children.map(children, (child) =>
      typeof child === "string" &&
      child.trim().length > 12 &&
      highlights.some((text) => text.includes(child.trim())) ? (
        <mark>{child}</mark>
      ) : (
        child
      ),
    );
  const safe: Components = {
    td: ({ children, style }) => <td style={style}>{highlighted(children)}</td>,
    th: ({ children, style }) => <th style={style}>{highlighted(children)}</th>,
    // Each block takes its direction from its own first letters, so a Hebrew or Arabic line reads right to left.
    p: ({ node: _node, ...rest }) => <p dir="auto" {...rest} />,
    h1: ({ node: _node, ...rest }) => <h1 dir="auto" {...rest} />,
    h2: ({ node: _node, ...rest }) => <h2 dir="auto" {...rest} />,
    h3: ({ node: _node, ...rest }) => <h3 dir="auto" {...rest} />,
    h4: ({ node: _node, ...rest }) => <h4 dir="auto" {...rest} />,
    h5: ({ node: _node, ...rest }) => <h5 dir="auto" {...rest} />,
    h6: ({ node: _node, ...rest }) => <h6 dir="auto" {...rest} />,
    li: ({ node: _node, ...rest }) => <li dir="auto" {...rest} />,
    blockquote: ({ node: _node, ...rest }) => <blockquote dir="auto" {...rest} />,
    img: () => null,
    a: ({ children }) => <span>{children}</span>,
    table: ({ children }) => (
      <div
        className="markdown-table-scroll"
        role="region"
        aria-label={t("markdownRenderer.documentTable")}
        tabIndex={0}
      >
        <table>{children}</table>
      </div>
    ),
    ...components,
  };
  return (
    <ReactMarkdown
      {...props}
      skipHtml
      remarkPlugins={[remarkGfm]}
      components={safe}
    />
  );
}
