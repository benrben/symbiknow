// Fails when the built brain-ui bundle calls an /api action the brain's server does not have.
// The server's list is read from its source (server/crates/symbiknow-server/src/http.rs, or $BRAIN_HTTP_RS); the bundle's
// list is read from brain-dist/dist/index.js: every call of the request function (the one that fetch()es apiUrl(action))
// and every call of a function that builds a request URL. Prints the table and exits 1 on a stranger.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bundle = path.join(root, "brain-dist", "dist", "index.js");
const serverSource = process.env.BRAIN_HTTP_RS || path.join(root, "..", "server", "crates", "symbiknow-server", "src", "http.rs");
if (!existsSync(bundle)) { console.error("check-brain-actions: no bundle at", bundle); process.exit(2); }
if (!existsSync(serverSource)) { console.error("check-brain-actions: no server source at", serverSource); process.exit(2); }

/** The action names of one `match action { "a" | "b" => ... }` in the server, by method. */
function serverActions(text) {
  const out = { GET: new Set(), POST: new Set() };
  for (const [method, fn] of [["GET", "fn handle_api_get"], ["POST", "fn handle_api_post"]]) {
    const start = text.indexOf(fn);
    const body = text.slice(start, text.indexOf("\n}\n", start));
    for (const arm of body.matchAll(/^ {8}((?:"[a-z-]+"\s*\|?\s*)+)=>/gm))
      for (const name of arm[1].matchAll(/"([a-z-]+)"/g)) out[method].add(name[1]);
  }
  return out;
}
const server = serverActions(readFileSync(serverSource, "utf8"));
if (!server.GET.size || !server.POST.size) { console.error("check-brain-actions: found no actions in", serverSource); process.exit(2); }

const code = readFileSync(bundle, "utf8");
const lines = code.split("\n");

/** The text of a call's arguments, from the "(" at `open`, split at top-level commas. */
function callArguments(open) {
  const args = [];
  let depth = 0, quote = "", current = "";
  for (let i = open; i < code.length; i++) {
    const c = code[i];
    if (quote) {
      current += c;
      if (c === "\\") current += code[++i];
      else if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { quote = c; current += c; continue; }
    if ("([{".includes(c)) { depth++; if (depth > 1) current += c; continue; }
    if (")]}".includes(c)) { depth--; if (depth === 0) { args.push(current.trim()); return args; } current += c; continue; }
    if (c === "," && depth === 1) { args.push(current.trim()); current = ""; continue; }
    current += c;
  }
  return args;
}
/** The action a request path starts with: "library?x=1" -> library; "${a ? "download" : "original"}?id" -> both. */
function actionsOf(expression) {
  const found = new Set();
  const literal = /^[`"']([a-z][a-z-]*)(?:[?/`"'$]|$)/.exec(expression);
  if (literal) found.add(literal[1]);
  else if (/^`\$\{/.test(expression)) for (const m of expression.slice(0, expression.indexOf("}")).matchAll(/"([a-z][a-z-]*)"/g)) found.add(m[1]);
  return found;
}
/** A call whose first argument is a name: the strings of the nearest assignment to it. */
function resolve(name, at) {
  const before = code.slice(0, at).split("\n");
  for (let i = before.length - 1; i >= Math.max(0, before.length - 60); i--) {
    const m = new RegExp(`(?:const|let|var)\\s+${name.replace(/\$/g, "\\$")}\\s*=\\s*(.*)`).exec(before[i]) || new RegExp(`[,\\s]${name.replace(/\$/g, "\\$")}\\s*=\\s*([^=].*)`).exec(before[i]);
    if (m) {
      const found = new Set();
      for (const s of m[1].matchAll(/"([a-z][a-z-]*)(?:\?)?"/g)) found.add(s[1]);
      return found;
    }
  }
  return new Set();
}

// Functions that fetch(builder(...)), and what they fetch.
const fetched = []; // { fn, builder }
for (const m of code.matchAll(/fetch\(\s*([\w$]+)\(/g)) {
  const fn = [...code.slice(0, m.index).matchAll(/(?:async\s+)?function\s+([\w$]+)\s*\(/g)].pop();
  fetched.push({ fn: fn?.[1], builder: m[1] });
}
// A helper defined as const helper = (x) => other(`...`) wraps another function with a path of its own.
const wrapperOf = new Map(); // helper -> { target, actions }
for (const m of code.matchAll(/(?:const|let|var)\s+([\w$]+)\s*=\s*\([^)]*\)\s*=>\s*([\w$]+)\(/g)) {
  const open = m.index + m[0].length - 1;
  wrapperOf.set(m[1], { target: m[2], actions: actionsOf(callArguments(open)[0] ?? "") });
}
// The path-taking URL builder is the one that no wrapper's target chain starts from a path: it is not itself a wrapper.
const isWrapper = (name) => wrapperOf.has(name) && wrapperOf.get(name).actions.size > 0;
const builders = new Set(fetched.map((f) => f.builder).filter((b) => !isWrapper(b)));
for (const [helper, { target }] of wrapperOf) if (builders.has(target) && !isWrapper(helper)) builders.add(helper);
// The path-taking request function is the one whose fetch uses such a builder; a function that fetches a wrapper's URL takes a document.
const requestFns = new Set(fetched.filter((f) => f.fn && builders.has(f.builder)).map((f) => f.fn));
const callers = new Set([...requestFns, ...builders]);
const used = new Map(); // action -> { methods:Set, sites:number }
const unresolved = [];
const note = (action, method, line) => {
  const entry = used.get(action) ?? { methods: new Set(), lines: [] };
  entry.methods.add(method);
  entry.lines.push(line);
  used.set(action, entry);
};
for (const [helper, { actions }] of wrapperOf) if (isWrapper(helper)) for (const a of actions) note(a, "GET", 0);
for (const name of callers) {
  const re = new RegExp(`(?<![\\w$.])${name.replace(/\$/g, "\\$")}\\(`, "g");
  for (const m of code.matchAll(re)) {
    const before = code.slice(Math.max(0, m.index - 24), m.index);
    if (/function\s+$|=>\s*$/.test(before)) continue; // the definition itself
    const args = callArguments(m.index + m[0].length - 1);
    if (!args.length) continue;
    const line = code.slice(0, m.index).split("\n").length;
    // fetch(builder(...)) inside the request function is the definition's own call, not a use.
    if (/fetch\(\s*$/.test(before)) continue;
    const isBuilder = builders.has(name);
    const method = isBuilder ? "GET" : args.length > 1 && args[1] !== "void 0" && args[1] !== "undefined" ? "POST" : "GET";
    let actions = actionsOf(args[0]);
    if (!actions.size && /^[\w$]+$/.test(args[0])) actions = resolve(args[0], m.index);
    if (!actions.size) { unresolved.push(`line ${line}: ${name}(${args[0].slice(0, 60)}…)`); continue; }
    for (const a of actions) note(a, method, line);
  }
}

// Names that used to be actions and must not appear as a request path anywhere in the bundle.
const retired = ["ask", "focus", "changed-since", "notes", "check-note", "imagine", "job", "retry-index", "thumbnail", "pdf-page",
  "rename-folder", "move-folder", "move-documents", "bulk-download", "agent-chat", "agents", "agent-models", "agent-sessions", "changes", "link"];
const stale = retired.filter((name) => new RegExp(`["\`']${name}(?:\\?[^"\`']*)?["\`']`).test(code) && used.has(name));

const rows = [...used.entries()].sort(([a], [b]) => a.localeCompare(b));
const problems = [];
console.log("action".padEnd(24) + "bundle".padEnd(10) + "server");
for (const [action, { methods }] of rows) {
  const ok = [...methods].every((m) => server[m].has(action));
  const inServer = ["GET", "POST"].filter((m) => server[m].has(action)).join("+") || "NOT IN SERVER";
  console.log(action.padEnd(24) + [...methods].join("+").padEnd(10) + inServer + (ok ? "" : "   <-- not allowed for this method"));
  if (!ok) problems.push(`${action} (${[...methods].join("+")}) is not a server action for that method`);
}
const never = [...server.GET, ...server.POST].filter((a, i, all) => all.indexOf(a) === i && !used.has(a)).sort();
console.log("\nserver actions the bundle never calls:", never.join(", ") || "none");
for (const line of unresolved) problems.push("could not read the action of " + line);
for (const name of stale) problems.push(`"${name}" is called but retired`);
if (problems.length) { console.error("\ncheck-brain-actions: FAILED\n  " + problems.join("\n  ")); process.exit(1); }
console.log(`\ncheck-brain-actions: ok, ${rows.length} actions, all in the server's list (${serverSource.replace(root + "/", "")})`);
