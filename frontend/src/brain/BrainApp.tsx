import "./styles";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ErrorInfo, type ReactNode } from "react";
import { setApiBase } from "./runtime";
import { RootContext } from "../shared/root";
import { WordsProvider, useT, type BrainWords } from "../shared/words";
import { FeaturesContext } from "../shared/features";
import { defaultWords, packageWords } from "./words";
import BrainShell from "./BrainShell";
import { BRAIN_VIEWS, type BrainView } from "../features/brain/types";
import type { BrainToken } from "./tokenNames";
import { HostContext, type HostOptions, type RuleAction } from "../shared/host";

/** CSS variables to set on the root: a known token name, or any `--custom` property. Values are plain CSS. */
export type BrainTheme = Partial<Record<BrainToken, string>> & Record<`--${string}`, string | undefined>;

export type BrainAppProps = {
  /** Where the host's server forwards to the brain's /api: every request goes to `${apiBase}/<action>`. */
  apiBase: string;
  /** Set any of the screens' CSS variables on the root (on top of the host's own CSS). */
  theme?: BrainTheme;
  /** Replace any text; what you leave out stays English. */
  words?: Partial<BrainWords>;
  /** Called when the person moves to another screen, so the host can mirror it in its own router. */
  onNavigate?: (view: BrainView) => void;
  /** The screen to start on (default "library"). Changing it later moves the screen. */
  initialView?: BrainView;
  /** BCP 47 tag for plural rules in words (default: the browser's). */
  locale?: string;
  /** An image for the small brand spot at the top of the folder list; a neutral mark by default. */
  logoSrc?: string;
  /**
   * The label to print for a folder path, called for every folder the screens show (lists, headings, crumbs, menus, dialogs).
   * Example: `(f) => f.replace(/^Organizations \/ [^/]+ \/ Factories/, "Anything / Factories")`.
   * Lists show the last part of the label, so give each level its own last part; levels that get the same one become one crumb.
   * Only what is printed changes: the paths you type in a dialog and the ones sent to the brain stay as they are.
   */
  pathLabels?: (folder: string) => string;
  /**
   * A button to add to each line of a rules file (see `isRulesFile`), for example `[{ label: "Make it a Check", onSelect: (rule) => … }]`.
   * With at least one, a rules file shows its lines as a list with a ⋯ menu per line, and the line "A rule is a strong hint, not a lock."
   */
  ruleActions?: readonly RuleAction[];
  /** Which files are rules files. Default: a file named `preferences.md`. */
  isRulesFile?: (doc: { filename: string; folder?: string }) => boolean;
  /**
   * The simple layout: the home is the search box and the newest notes grouped by place, the tabs are Library and Organization,
   * and Focus, What changed, Freshness and Transfers sit under "More". Off by default (the full layout).
   */
  simpleView?: boolean;
  /** For `simpleView`: the heading a note is grouped under, given its folder. Default: the folder itself (shown through `pathLabels`). */
  noteGroup?: (folder: string) => string;
  /** Leave out this package's own folder list when the host already has a sidebar. Off by default. */
  hideSidebar?: boolean;
  className?: string;
  style?: CSSProperties;
};

class Guard extends Component<{ children: ReactNode; message: string; retry: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="empty" role="alert">
        <h2>{this.props.message}</h2>
        <button onClick={() => this.setState({ failed: false })}>{this.props.retry}</button>
      </div>
    );
  }
}
function Guarded({ children }: { children: ReactNode }) {
  const t = useT();
  return <Guard message={t("app.failed")} retry={t("app.retry")}>{children}</Guard>;
}

/** The brain's screens in one element. It sets nothing outside itself and never touches the page's address. */
export function BrainApp(props: BrainAppProps) {
  const { apiBase, theme, words, onNavigate, initialView = "library", locale, logoSrc, className, style, hideSidebar } = props;
  const { pathLabels, ruleActions, isRulesFile, simpleView, noteGroup } = props;
  const host = useMemo<HostOptions>(() => ({ pathLabels, ruleActions, isRulesFile, simpleView, noteGroup }), [pathLabels, ruleActions, isRulesFile, simpleView, noteGroup]);
  setApiBase(apiBase); // before any child asks for data
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [view, setViewState] = useState<BrainView>(BRAIN_VIEWS.includes(initialView) ? initialView : "library");
  const lastInitial = useRef(initialView);
  useEffect(() => {
    if (lastInitial.current !== initialView && BRAIN_VIEWS.includes(initialView)) setViewState(initialView);
    lastInitial.current = initialView;
  }, [initialView]);
  const navigate = useRef(onNavigate);
  navigate.current = onNavigate;
  const setView = useCallback((next: BrainView) => {
    setViewState((old) => {
      if (old !== next) queueMicrotask(() => navigate.current?.(next));
      return next;
    });
  }, []);
  const allWords = useMemo(() => ({ ...packageWords, ...words }), [words]);
  const themeStyle = useMemo(() => {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(theme || {}))
      if (value !== undefined) out[key.startsWith("--") ? key : "--" + key] = value;
    return { ...out, ...style } as CSSProperties;
  }, [theme, style]);
  return (
    <div ref={setRoot} className={"brain-root" + (className ? " " + className : "")} style={themeStyle} lang={locale}>
      <RootContext.Provider value={root}>
        <FeaturesContext.Provider value={features}>
        <HostContext.Provider value={host}>
        <WordsProvider words={allWords} locale={locale} brandLogoSrc={logoSrc}>
          {root && (
            <Guarded>
              <BrainShell root={root} view={view} onView={setView} hideSidebar={hideSidebar} />
            </Guarded>
          )}
        </WordsProvider>
        </HostContext.Provider>
        </FeaturesContext.Provider>
      </RootContext.Provider>
    </div>
  );
}
export { defaultWords };
const features = { connections: false, imagine: false };
