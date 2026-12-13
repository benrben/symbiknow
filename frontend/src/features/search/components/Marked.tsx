import { Fragment } from "react";

/** A line of text with every match of `pattern` in a <mark>. A pattern that matches nothing, or an empty text, shows the text as it is. */
export default function Marked({ text, pattern }: { text: string; pattern?: RegExp }) {
  if (!pattern || !text) return <>{text}</>;
  const parts: { text: string; hit: boolean }[] = [];
  let last = 0;
  for (const found of text.matchAll(new RegExp(pattern.source, pattern.flags))) {
    if (!found[0]) continue;
    if (found.index > last) parts.push({ text: text.slice(last, found.index), hit: false });
    parts.push({ text: found[0], hit: true });
    last = found.index + found[0].length;
  }
  if (!parts.length) return <>{text}</>;
  if (last < text.length) parts.push({ text: text.slice(last), hit: false });
  return <>{parts.map((part, i) => <Fragment key={i}>{part.hit ? <mark>{part.text}</mark> : part.text}</Fragment>)}</>;
}
