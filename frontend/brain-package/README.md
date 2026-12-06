# brain-ui

The brain's screens as one React element: library (folders, files), reader (versions, history, edit by new
version, delete, describe an image), search and ask with citations, focus ("what is related to my task"),
what changed since a date, freshness (notes pinned to lines), organization, and transfers. It brings no name,
logo or colours of its own: it wears the host's.

## Install

```sh
npm install ../path/to/brain-ui-0.1.1.tgz     # from `npm run brain:pack` in the repo's frontend/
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
  initialView="library"                     // library | search | focus | changes | freshness | organization | transfers
  onNavigate={(view) => sync(view)}         // the host mirrors the screen in its own router
/>
```

The browser never holds a key: the host's server adds the bearer token and `X-Brain-Actor`.
The package keeps its own screen in memory; it does not read or write the address, the title or `<html>`/`<body>`.
Dark mode follows the `dark` class on `<html>`.
