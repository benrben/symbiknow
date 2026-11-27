---
name: symbiknow-writing
description: Sets the rules for creating documents that people can read and Symbiknow can search, including file type, size, structure, splitting and diagrams. Use before creating, splitting or rewriting any document for the library.
---

# Writing documents

## Choose a file type

All file types are allowed. Pick the one that suits the content.

| Content | Best type | Watch out for |
|---|---|---|
| Notes, guides, decisions | Markdown | The reader hides images and does not make links clickable; Mermaid shows as code |
| Finished reports with layout | PDF | Up to 1,000 pages are extracted; very large PDFs may not preview |
| Diagrams, screenshots, charts | PNG, JPG, WebP | Searchable only through the `description` you upload with it |
| Vector diagrams | SVG | Searched by its text; keep labels as real text |
| Web pages and rich reports | HTML | The reader strips scripts, styles, links and images; the original keeps them |
| Tables and data | CSV, XLSX | Formulas use saved values; charts are not searched |
| Word documents | DOCX | Charts are not searched |
| Code and plain text | TXT, PY, SH | Must be UTF-8 |
| Slides and old Office files | Any | Stored only; add a PDF export if it should be searchable |

## Size

- Aim for 4,000 tokens or fewer.
- Up to 8,000 is fine if the topic cannot split cleanly.
- Above 8,000, split it.
- 8,000 tokens is roughly 6,000 English words or 32,000 characters. The ratio changes by language.

**Why:** Search returns short passages. A file about one topic keeps each passage focused, so the right one is found and scored well.

Never split a source original such as a contract, paper or export. Keep it exact, and add a small summary note beside it.

## Split a big document

1. Split by topic, not by line count.
2. Give each file a clear name, like `billing-refunds.md`, not `part-2.md`.
3. Make each file work alone, with its own title and summary.
4. Add one short hub file listing each part with its name, `document_id` and one line about it.
5. Keep the parts in the same folder.
6. Keep tables and code blocks whole.

## Structure

Use [the document template](assets/document-template.md). Project, idea, thought, person and lesson files have their own templates in `symbiknow-projects`, `symbiknow-thoughts` and `symbiknow-memory`.

- **One job:** each document is a how-to, a reference, an explanation or a tutorial.
- **Title:** states the exact subject.
- **Summary:** comes first, in 2–4 sentences, with the answer up front. Search adds the first passage as context for deep matches.
- **Facts block:** status, owner, updated date, what it applies to and what it replaces.
- **Headings:** describe the content and stay under 70 characters.
- **Sections:** one idea each, about 300 words or fewer, with the main point first.
- **Sentences:** about 15 words on average, 25 at most.
- **Subject:** name it in each section. Do not write "it" or "see above", because passages are often read alone.
- **Lists and tables:** use lists for steps and tables for comparisons.
- **Sources:** end with where the information came from.

## What to save

**Save:** facts with units and dates, decisions and their reasons, steps, definitions, exceptions, owners and sources.

**Do not save:** chat logs, scratch notes, copies, temporary output that can be rebuilt, secrets, or huge unedited dumps unless they are needed as a source.

Keep one current file per topic. Update it instead of adding `v2` files; old versions stay in its history.

## Diagrams and visuals

- Use a picture when it explains faster than words: flows, structures and trends.
- Show one idea per picture, with about 5–9 boxes.
- Give charts a title that states the finding, with labeled axes, units and a date.
- Save pictures as separate PNG or SVG files, or use a PDF to keep text and pictures together.
- Refer to a picture by its name and `document_id`.
- Upload each image with a `description`: what it shows and what it is for, with its main finding, such as "Refunds peaked in February at 18." Search reads text only, so this is how the image is found.
- Put longer details (scales, values, relationships and trends) in a text file next to it.
- Save chart data as CSV or text.

Search reads text only. A fact that exists only in a picture's pixels cannot be found or checked.

## Before upload

Check that the file has one job, fits the size rule, starts with a summary, and has its visual facts in text. Then read `symbiknow-storing`.
