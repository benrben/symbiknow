---
name: symbiknow-thoughts
description: Captures and recalls the user's personal ideas and thoughts in Symbiknow. Gives one file per idea in Ideas and a monthly thought journal in Thoughts, keeps the user's own words apart from agent notes, tracks idea status, and adds to an existing idea instead of duplicating it. Use when the user shares an idea, thinks out loud, asks you to remember a thought, or asks what they thought or had in mind about something.
---

# Ideas and thoughts

## Two kinds

| The user shares | Folder | File |
|---|---|---|
| An idea: something they might build, try, write or change | `Ideas` | `idea-<short-name>.md`, one per idea |
| A thought: a reflection, a worry, an opinion, a note to self | `Thoughts` | `thoughts-YYYY-MM.md`, one per month |

A decision or task for a project goes to the project (`symbiknow-projects`).

Templates: `read_skill` with name `symbiknow-thoughts` and path `assets/idea.md` or `assets/thoughts-month.md`.

## Capture an idea

1. Search first: `search` with `mode="semantic"` and `folder="Ideas"` for the idea's core. Also check
   `list_documents` with `folder="Ideas"`.
2. If the idea exists, add to its file with `read_text` and `edit_text`: a new dated quote, and any status change.
   Do not make a second file.
3. If it is new, fill the idea template and save it with `upload_folder` and `folder="Ideas"`.
4. Tell the user where it is saved.

## Keep the user's words apart

- Put the user's words, quoted and dated, under **In the user's words**. Keep their wording, even if rough.
- Put your summary, questions and suggestions under **Agent notes**.
- Never mix the two. A later reader must see what the user thought and what an agent added.
- Do not grow an idea into a plan unless the user asks. Capture it fast, then offer to explore it.

## Idea status

| Status | Meaning |
|---|---|
| `raw` | Just captured |
| `exploring` | The user is thinking it through |
| `planned` | The user decided to do it; name the project |
| `parked` | Kept for later |
| `dropped` | Decided against; keep the file and the reason |
| `done` | Built or finished; name where |

Record each change under **History** with its date and reason. A dropped idea is still knowledge: never delete it
unless the user asks.

## Capture a thought

1. `list_documents` with `folder="Thoughts"` to find this month's `thoughts-YYYY-MM.md`.
2. If it exists, `read_text` it, then `edit_text`: replace the newest `## ` entry heading with your new entry plus
   that heading, and set `Updated:` to today. Never make a second file for the same month.
3. If not, create it from the template with `upload_folder` and `folder="Thoughts"`.

Each entry starts with `## YYYY-MM-DD: <topic in a few words>`, then the user's words, then related projects or ideas
by filename.

## Recall

- "What ideas have I had about X?": `search` with `mode="semantic"` and `folder="Ideas"`, then read the files. Give
  each idea's name, status and date.
- "What was I thinking about X?": the same with `folder="Thoughts"`.
- All ideas: `list_documents` with `folder="Ideas"`.
- Quote the user's words exactly and give their date.

## Care

- These are personal. Save what the user shares for keeping. If a passing remark might be private, ask before saving.
- Never save secrets, or private details about other people beyond what the user wrote.
- Never judge, soften or rewrite the user's opinion.
