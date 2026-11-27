---
name: symbiknow-storing
description: Gives the steps for uploading new files and updating existing files in Symbiknow without creating duplicates. Use before calling upload, including retries and files over 256 KiB.
---

# Storing files

## Steps

1. Read `symbiknow-writing` if you are creating or rewriting the content.
2. Search first with `search`, using `mode="keyword"` and a distinctive phrase from the content. Filenames are not searchable text.
3. If the document exists, update it. Do not upload a copy.
4. Save it, then check every item's result:
   - A new file that belongs in a folder (most brain files, see `symbiknow-start`): `upload_folder` with the exact `folder` and one file. A plain `upload` leaves a new file Unfiled.
   - A change to a text file (Markdown, TXT, CSV, code): `read_text`, then `edit_text` with `document_id`, `expected_version` and exact `old` -> `new` replacements. You never resend the whole file. The file keeps its folder.
   - Any other update: `upload` with `document_id` and `expected_version`. The file keeps its folder.
5. Record `document_id` and `version` from the result.

## Edit a text file

- `read_text` returns the text and its `version`. Copy `old` from it exactly.
- Each `old` must occur exactly once; include a few more words if it repeats.
- To add a section, replace a heading with the new section plus that heading. To add at the end, replace the last line with itself plus the new text.
- On `Expected vN, found vM`: `read_text` again and redo the edit on vM.

## New file or update

- Without `document_id`, every upload creates a new document, even with the same filename.
- To update, send `document_id` and `expected_version`, the version you last read.
- On `Expected vN, found vM`: download vM, reconcile your change, and retry with vM.
- Results warn when the filename or identical bytes already exist. If you meant an update, upload again with that `document_id`.
- Set `filename` with its extension, because it is used for type detection.
- Set `source` to the original path or URL.

## Images need a description

Search reads text only. An image (PNG, JPG, WebP, GIF, BMP, TIFF) is found only through its `description`.

- Send `description` with every image in `upload` or `upload_folder`: what it shows and what it is for, in one to
  three sentences, at most 2,000 characters. Put the facts a reader needs into it, such as the values in a chart.
- Example: `"Bar chart of monthly refunds, Jan–Jun 2026. Refunds peaked in February at 18. Used in the Q2 support review."`
- An image without one is stored but shows `indexing_status: needs_description`. Add one with `describe`
  (`document_id`, `expected_version`, `description`). That saves a new version with the same bytes.
- Other files cannot carry a `description`; their own text is searched.

## Retries

`request_id` must be a UUID. Make one per logical upload and reuse it on every retry. Retries never create duplicates.

## Files over 256 KiB

Send chunks in order. Each carries `offset`, `total_size`, the lowercase whole-file `sha256`, and the same `request_id`. Set `final=true` on the last chunk.

## After upload

- A final chunk returns a `job_id` per file. Poll `get_job` and check the completed result.
- `stored=true` means the file is saved.
- `searchable` stays false while indexing runs, often 20–60 seconds. Search cannot find the file until then.
- Read any `warnings` in the result, and tell the user about them.
- `large_document` means a text file is over 8,000 tokens. It never blocks the upload and the file is saved. Consider splitting it by topic; see `symbiknow-writing`.

## Check saved metadata

`download` with `length=1` and `history=true` is a cheap way to read versions, metadata and indexing status.
