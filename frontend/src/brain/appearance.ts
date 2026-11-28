import { useEffect, useState } from "react";

/**
 * The embeddable build's theme source (it replaces features/appearance/preferences.ts at build time).
 * The host owns light and dark: it puts the class "dark" on <html>. This only reads it; it never writes to the page.
 */
export type Appearance = "dark" | "light" | "system";
const isDark = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");

export function useAppearance() {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const update = () => setDark(isDark());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  const theme = dark ? "dark" : "light";
  return { mode: theme as Appearance, theme, setAppearance: (_value: Appearance) => undefined };
}
