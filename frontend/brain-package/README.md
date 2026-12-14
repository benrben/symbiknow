# brain-ui

The brain's screens as one React element, for the brain server v0.2.x. Four screens:

- `library`: folders and files, with the reader (text, versions, history, edit by new version, delete, describe an image).
- `search`: exact text or a regular expression (match case, whole word), over the extracted text. Each hit shows the matching lines.
- `organization`: where each file was placed, who placed it, and the history. Rename or move a folder, or move a single file.
- `transfers`: upload files into the folder you are in, and see what happened to each one.

Pictures show the original. A PDF is read as its extracted text, with a link to the original. It brings no name,
logo or colours of its own: it wears the host's.

It calls only these server actions: `library`, `search`, `document`, `card`, `history`, `organization-history`, `organization-correction`,
`upload`, `describe`, `delete-document`, `original`, `download`. `npm run brain:build` checks the built bundle against the server's list.

## Install

```sh
npm install ../path/to/brain-ui-0.2.2.tgz     # from `npm run brain:pack` in the repo's frontend/
```

Peer dependencies: `react` and `react-dom` 19.

## Use

```tsx
import { BrainApp, type BrainView, type BrainWords } from "brain-ui";
import "brain-ui/style.css";      // the screens, every rule under .brain-root
import "brain-ui/fa-tokens.css";  // optional: points the screens' variables at Factory Anything's --c-* tokens

<BrainApp
  apiBase="/brain-api"                      // the host's server forwards `${apiBase}/<action>` to the brain's /api/<action>
  words={{ "nav.library": "Library" }}      // any part of defaultWords; the rest stays English
  theme={{ "--accent": "#c2410c" }}         // any CSS variable, set on the root
  initialView="library"                     // library | search | organization | transfers
  onNavigate={(view) => sync(view)}         // the host mirrors the screen in its own router
/>
```

The browser never holds a key: the host's server adds the bearer token and `X-Brain-Actor`.
The package keeps its own screen in memory; it does not read or write the address, the title or `<html>`/`<body>`.
Dark mode follows the `dark` class on `<html>`.

## Options for a host (all optional; without them the screens are the full layout, with the brain's own paths and words)

```tsx
<BrainApp
  apiBase="/brain-api"
  pathLabels={(folder) => folder.replace(/^Organizations \/ [^/]+ \/ Factories/, "Anything / Factories")}
  simpleView                       // home = search + recent files grouped by place; Library and Organization tabs; Transfers under "More"
  noteGroup={(folder) => folder.split(" / ").slice(0, 4).join(" / ")}   // simpleView: what a file is grouped under (default: its folder)
  hideSidebar                      // the host has its own sidebar
  ruleActions={[{ label: "Make it a Check", onSelect: (rule) => openCheck(rule.text) }]}
  isRulesFile={(doc) => doc.filename === "preferences.md"}              // default
/>
```

- `pathLabels(folder)` is called for every folder printed (lists, headings, crumbs, menus, dialogs). Lists show the last part of the label,
  so give each level its own last part; levels the host gives the same last part become one crumb. Only printing changes: the paths a person types
  in a dialog, and the ones sent to the brain, stay as stored.
- `ruleActions`: each bullet of a rules file (`- 2026-11-28: text <!-- brain: by=person; job=… -->`) is listed with a ⋯ menu holding these actions,
  and the line "A rule is a strong hint, not a lock. Make it a Check to be sure." (word `rules.hint`) shows under the list. `onSelect` gets
  `{ text, date, by, job, document_id, version, filename, folder }` (type `BrainRule`).

## Props of `BrainApp`

`apiBase` (required), `theme`, `words`, `onNavigate`, `initialView`, `locale`, `logoSrc`, `pathLabels`, `ruleActions`, `isRulesFile`,
`simpleView`, `noteGroup`, `hideSidebar`, `className`, `style`.

Other exports: `defaultWords`, `BRAIN_VIEWS`, `brainTokenNames`, and the types `BrainView`, `BrainWords`, `WordKey`, `BrainToken`, `BrainTheme`,
`BrainAppProps`, `BrainRule`, `RuleAction`.

## What it does not have

The 0.2 server has no jobs, no pages, no pagination and no model: so there is no ask or answer mode, no "focus", "changes since" or "freshness" screen,
no notes, no retry-index button, no bulk download, no thumbnails or PDF page images. A search always runs on the server's `search` action.
Folder rename and move are done by moving each file with `organization-correction`, so they are one request per file. "Remove folder" moves the files to Unfiled the same way: the server's `delete-folder` deletes the files for good, so the screens never call it.
Uploads are one request each; the server's request-body limit applies.
