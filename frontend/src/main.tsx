import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import { WordsProvider } from "./shared/words";
import "@fontsource-variable/epilogue/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./styles/styles.css";
import "./styles/readable-library.css";
import "./styles/redesign.css";
import "./styles/knowledge-icons.css";
import "./styles/connected-workspace.css";
import "./styles/ink.css";
import "./styles/quiet.css";
import "./features/appearance/preferences";
// This app is the original, with its own name and logo.
const words = { "sidebar.brandName": "Symbiknow" };
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <WordsProvider words={words} brandLogoSrc="/icons/symbiknow.svg">
      <App />
    </WordsProvider>
  </React.StrictMode>,
);
