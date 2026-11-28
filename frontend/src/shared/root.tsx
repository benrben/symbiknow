import { createContext, useContext } from "react";

/**
 * The element that carries this UI's theme variables and receives its dialogs and menus.
 * Ben's own app has none (the document is its root and portals go to <body>); the embeddable package gives its root div.
 */
export const RootContext = createContext<HTMLElement | null>(null);
/** Where a portal renders. undefined means Radix's default, <body>. */
export const usePortalContainer = () => useContext(RootContext) ?? undefined;
/** Reads custom properties as the screens see them, for places CSS cannot reach (a sandboxed preview's own document). */
export function useCssValues<K extends string>(names: readonly K[]): Record<K, string> {
  const root = useContext(RootContext) ?? document.documentElement;
  const style = getComputedStyle(root);
  return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name).trim()])) as Record<K, string>;
}
