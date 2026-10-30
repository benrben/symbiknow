---
name: symbiknow-removing
description: Gives the safe steps for permanently deleting one Symbiknow file. Use before calling remove_file, or when a user asks to delete, clean up or tidy files.
---

# Removing files

`remove_file` permanently deletes one document and ALL its saved versions, links and index entries. It cannot be undone.

## When to remove

- Remove only when the user asks to remove that file.
- "Tidy up" or "clean up" is not a request to delete. Propose changes instead.
- If more than one document matches, list them and ask which one.

## Steps

1. Find the exact document with `list_documents` or `search`.
2. Read its current version, for example with `download` using `length=1` and `history=true`.
3. Call `remove_file` with `document_id` and `expected_version`.
4. Report the `deleted` receipt.

## Rules

- Filenames never select a deletion.
- A stale version is rejected. Read the file again, and check that the user still wants it removed.
- Identical retries are safe.
- Removal is blocked during an organization rebuild. Wait for it to finish.
