---
name: symbiknow-memory
description: Keeps everything else a long-term brain needs in Symbiknow - the user's preferences and ways of working (Me), people (People), lessons learned (Lessons), and links, tools, services and terms (References). Says what is worth remembering, what must never be saved, and how to keep memory current. Use when the user says "remember", tells you how they like things done, corrects you, mentions a person or resource to keep, or after a mistake worth learning from.
---

# Memory: everything else worth remembering

## Where it goes

| Kind | Folder | File |
|---|---|---|
| How the user works: preferences, rules, corrections they gave | `Me` | `me-how-i-work.md`, one file with a section per theme |
| The user's goals, background and setup (machines, tools, account names) | `Me` | `me-goals.md`, `me-setup.md` |
| A person the user works with | `People` | `person-<name>.md` |
| A lesson learned | `Lessons` | `lesson-<short-name>.md` |
| Links, tools, services, accounts, terms | `References` | `references-<area>.md`, `glossary.md` |
| A routine or checklist the user repeats | `References`, or the project | `how-to-<task>.md` |

A technical fact about a tool, platform or field ("PyTorch MPS is not thread-safe") goes in `Domains`
(`symbiknow-projects`), even when a mistake taught it. `Lessons` keeps rules about how to work ("check the backup
before deleting").

Templates: `read_skill` with name `symbiknow-memory` and path `assets/person.md` or `assets/lesson.md`. Other files
follow the `symbiknow-writing` template.

## What is worth remembering

Save it when a future session would act differently because of it:

- A correction or preference: "answer in simple English", "never push without tests". Keep the reason if given.
- A fact about the user's world that no repo holds.
- A lesson: what happened, why, and the rule for next time.

Skip small talk, anything the code shows, and temporary state.

## Never save

Passwords, API keys, tokens, private keys, recovery codes, card or ID numbers, and health, money or legal details
about other people.

If the user asks you to save a secret, say no, and suggest a password manager. You may save where it is kept, such
as "The API key is in the password manager under 'OpenAI'".

## How to save

1. Search first: `search` with `mode="keyword"` for names, or `mode="semantic"` for topics, scoped to the folder.
   Update the file you find instead of creating another.
2. Keep one fact in one place. When a preference changes, replace the old line; version history keeps the old one.
3. Write each item so it stands alone, with its date: "Prefers tables over long paragraphs (said 2026-11-20)."
4. Set `Updated:` to today.
5. New file: `upload_folder` with the folder. Change: `read_text`, then `edit_text` with exact replacements.
6. Tell the user what you saved.

## Use it

- Before work for the user, `ask` with `folder="Me"` how they want that kind of work done, and follow it.
- Before writing to or about a person, read their file in `People`.
- Before a risky step (deleting, migrating, publishing), `search` in `Lessons`.

## People

Save only what the user tells you, and only what helps working with that person: role, what they handle, how they
like to be contacted. Never save sensitive personal details.

## Keep memory current

- `notes` lists lines another file has made outdated. Fix the line, or close the note with `check_note`.
- `imagine` before changing a fact shows every other line that still states it.
- `changed_since` shows what changed since a date.
- If two files disagree, trust the newer `dated` one, fix the older file, and tell the user.
- Duplicates: move everything into one file, then ask the user before deleting the other (`symbiknow-removing`).
