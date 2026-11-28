import { createContext, createElement, useContext, useMemo, type ReactNode } from "react";

import { defaultWords } from "./wordsDefaults";

/**
 * Texts may hold `{name}` slots and plural forms: `{count, plural, one {# file} other {# files}}`
 * (`#` is the number; Intl.PluralRules picks the form, so languages with more forms can add `two`, `few`, `many`).
 */
export { defaultWords };
export type WordKey = keyof typeof defaultWords;
/** A complete set of words. Hosts pass any part of it; the rest falls back to the English defaults. */
export type BrainWords = { [K in WordKey]: string };
export type Vars = Record<string, string | number>;
export type T = (key: WordKey, vars?: Vars) => string;

function plural(locale: string | undefined, n: number) {
  try { return new Intl.PluralRules(locale).select(n); } catch { return n === 1 ? "one" : "other"; }
}
/** Fills `{slots}` and `{n, plural, ...}` in one text. Exported for tests. */
export function formatText(text: string, vars: Vars = {}, locale?: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c !== "{") { out += c; continue; }
    let depth = 1, j = i + 1;
    while (j < text.length && depth) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; j++; }
    if (depth) { out += text.slice(i); break; }
    const inner = text.slice(i + 1, j - 1);
    const head = /^\s*([\w.]+)\s*,\s*plural\s*,([\s\S]*)$/.exec(inner);
    if (!head) {
      const name = inner.trim();
      out += name in vars ? String(vars[name]) : "{" + inner + "}";
    } else {
      const n = Number(vars[head[1]] ?? 0);
      const forms: Record<string, string> = {};
      const rest = head[2];
      for (let k = 0; k < rest.length;) {
        const m = /\s*(=?\w+)\s*\{/.exec(rest.slice(k));
        if (!m) break;
        const start = k + m[0].length;
        let d = 1, e = start;
        while (e < rest.length && d) { if (rest[e] === "{") d++; else if (rest[e] === "}") d--; e++; }
        forms[m[1]] = rest.slice(start, e - 1);
        k = e;
      }
      const chosen = forms["=" + n] ?? forms[plural(locale, n)] ?? forms.other ?? "";
      out += formatText(chosen.replaceAll("#", String(n)), vars, locale);
    }
    i = j - 1;
  }
  return out;
}

type Brand = { logoSrc?: string };
type Context = { words: Partial<BrainWords>; locale?: string; brand: Brand };
const WordsContext = createContext<Context>({ words: {}, brand: {} });
let active: Context = { words: {}, brand: {} };

/** Gives the screens below their words. Without one, the English defaults apply. */
export function WordsProvider(props: { words?: Partial<BrainWords>; locale?: string; brandLogoSrc?: string; children?: ReactNode }) {
  const { words, locale, brandLogoSrc } = props;
  const value = useMemo(() => ({ words: words || {}, locale, brand: { logoSrc: brandLogoSrc } }), [words, locale, brandLogoSrc]);
  active = value; // code outside components (errors, helpers) speaks in the latest words
  return createElement(WordsContext.Provider, { value }, props.children);
}
function translate(context: Context, key: WordKey, vars?: Vars) {
  const text = context.words[key] ?? defaultWords[key];
  return vars || text.includes("{") ? formatText(text, vars, context.locale) : text;
}
/** For code that is not a component: a message built when something happens, in the words now in force. */
export const tNow: T = (key, vars) => translate(active, key, vars);
export const defaultT = tNow;
const KINDS: Record<string, WordKey> = {
  PDF: "kind.pdf", Image: "kind.image", Markdown: "kind.markdown", HTML: "kind.html",
  CSV: "kind.csv", Word: "kind.word", Text: "kind.text", File: "kind.file",
};
/** The name of a file kind (the codes from kind() in the client) in the current words. */
export const kindWord = (t: T, kind: string) => (KINDS[kind] ? t(KINDS[kind]) : kind);
export function useT(): T {
  const { words, locale } = useContext(WordsContext);
  return useMemo<T>(() => (key, vars) => translate({ words, locale, brand: {} }, key, vars), [words, locale]);
}
export const useBrand = () => useContext(WordsContext).brand;
