---
name: symbiknow-projects
description: Keeps project knowledge in Symbiknow for one or many projects, plus knowledge shared across projects (domains). Gives the folder layout, the standard files (overview, status, decision log, topic notes), and when to read and update each. Use when starting, resuming or finishing work on a project, when something is decided, or when you learn something about a project or a domain that a later session needs.
---

# Projects and domains

## Layout

Each project has one folder: `Projects / <Project>`, using the user's name for it (`Projects / Factory Anything`).

| File | What it holds | When it changes |
|---|---|---|
| `<project>-overview.md` | What the project is and why, where the code lives (repo path or URL), stack, how to run and test it, its main parts, the domains it relies on | Rarely |
| `<project>-status.md` | The state now: what works, what is in progress, next steps, open problems, what the last session did | Every work session |
| `<project>-decisions.md` | Decision log, newest first: date, decision, why, what was rejected | When something is decided |
| `<project>-<topic>.md` | One topic each: a design, a how-to, known problems, test results | As needed |

`<project>` is a short lowercase slug, such as `factory-anything`. Filenames start with it, so files stay clear when
search returns them alone.

Knowledge that holds for several projects lives once in `Domains / <Domain>`, such as
`Domains / Apple GPU / apple-gpu-threading.md`. A project's overview names the domain files it relies on.

Templates: `read_skill` with name `symbiknow-projects` and path `assets/project-overview.md`,
`assets/project-status.md` or `assets/decision-log.md`.

## Start or resume work

1. `list_documents` with `folder="Projects / <Project>"`. If it is empty, see "New project".
2. Read `<project>-status.md` with `read_text`, then the overview if you need it.
3. `focus` with your task. For a project question, `ask` with `folder="Projects / <Project>"`. For a question that
   may span projects or domains, `ask` without a folder.
4. Returning after a while: `changed_since` with the status file's `Updated:` date shows what changed since.
5. Check `notes` on the files you rely on.

## New project

A new project always gets both files, even when they are short. Do not fold one into the other: the overview answers
"what is it and why" long after the status has moved on.

1. Fill the overview and status templates with what you know: what the project does goes in the overview's summary.
   Write "Unknown" for the rest; never invent.
2. Save both in one `upload_folder` call with `folder="Projects / <Project>"`.
3. Add `<project>-decisions.md` when the first decision is made, and note the decision in the status file.

## While you work

Save at the moment you learn something. A session can end at any time.

| You learn | Save it in |
|---|---|
| A decision, by the user or agreed with them | Top of `<project>-decisions.md`: date, decision, why, rejected options |
| A fact a later session needs that the code does not show | The topic file, or the overview |
| A problem that cost time, and its fix | `<project>-<topic>.md`, or `<project>-known-problems.md` |
| Something true for more than one project | A file in `Domains / <Domain>` |
| The user's preference about how to work | `Me` (see `symbiknow-memory`) |

## Update, do not duplicate

1. `read_text` the current version.
2. Before changing a fact (a port, a version, a limit, a name), call `imagine` with the old and new line. Update every
   other line it lists.
3. `edit_text` with `document_id`, `expected_version` and exact replacements: change only what changed, and set
   `Updated:` to today in the same call. A new decision goes above the newest one. The file keeps its folder.

Old versions stay in the file's history, so replace an outdated line instead of keeping both.

## Finish

Update `<project>-status.md`: what changed, the state now, next steps, open problems, `Updated:` today. Then tell the
user what you saved.

## Several projects

- One folder per project. Never mix two projects in one file.
- To compare projects, `ask` without a folder, or once per project folder.
- Shared knowledge lives once in `Domains`. Projects refer to it by filename instead of copying it.
- A finished or paused project keeps its folder; set `Status:` in its status file to `Paused` or `Archived`.

## Do not save

- What the repo already records: code structure, file lists, commit history, anything reading the code shows. Save
  the why, and what the code cannot show.
- Step-by-step progress of the current task. The status file keeps only a short summary.
- Secrets.
