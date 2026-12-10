import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useState } from "react";
import { BrainApp, defaultWords, type BrainView, type BrainWords } from "../src/brain";
import "./fa-theme.css";
import "../brain-package/fa-tokens.css";
import "./demo.css";

// Example words: what a host that calls the whole thing "Brain" might say.
const exampleWords: Partial<BrainWords> = {
  "sidebar.brandName": "Brain",
  "nav.library": "Library",
  "nav.search": "Search and ask",
  "nav.focus": "Focus",
  "transfers.intro": "Bring files into the Brain, or take a whole folder out as one archive.",
};
// ?words=probe shows the key of every word instead of its text, to find any text that is not from the words object.
const probeWords = Object.fromEntries(Object.keys(defaultWords).map((key) => [key, "«" + key + "»"])) as Partial<BrainWords>;

// ?labels=1 prints "Anything" for "Organizations / solo"; ?simple=1 and ?hide=1 turn on the simple layout and hide the folder list;
// ?rules=1 adds a "Make it a Check" action to the lines of a file named preferences.md.
const demoLabels = (folder: string) => folder.replace(/^Organizations \/ solo/, "Anything").replace(/^Organizations$/, "Anything");

function Demo() {
  const params = new URLSearchParams(location.search);
  const [dark, setDark] = useState(params.get("theme") === "dark");
  const [view, setView] = useState<BrainView>((params.get("view") as BrainView) || "library");
  const [log, setLog] = useState<string[]>([]);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const words = useMemo(() => (params.get("words") === "probe" ? probeWords : exampleWords), []);
  return (
    <div className="demo-page">
      <header className="demo-bar">
        <strong>Host page</strong>
        <span className="demo-muted">The brain below follows this page's tokens. Screen: {view}</span>
        <button onClick={() => setDark((d) => !d)} aria-pressed={dark}>{dark ? "Light" : "Dark"} mode</button>
      </header>
      <main className="demo-brain">
        <BrainApp
          apiBase="/brain-api"
          words={words}
          initialView={view}
          pathLabels={params.get("labels") ? demoLabels : undefined}
          simpleView={!!params.get("simple")}
          hideSidebar={!!params.get("hide")}
          ruleActions={params.get("rules") ? [{ label: "Make it a Check", onSelect: (rule) => setLog((l) => [...l.slice(-4), "check: " + rule.text]) }] : undefined}
          onNavigate={(next) => { setView(next); setLog((l) => [...l.slice(-4), next]); }}
        />
      </main>
      <footer className="demo-muted" data-testid="navigate-log">onNavigate: {log.join(" → ") || "—"}</footer>
    </div>
  );
}
createRoot(document.getElementById("demo")!).render(<Demo />);
