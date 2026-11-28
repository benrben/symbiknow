---
name: symbiknow-organizing
description: Explains how to browse Symbiknow inventory, folders, projects and topics, and what organization means now that placement is manual. Use before calling list_documents, get_taxonomy or get_organization_history.
---

# Organizing

## The brain's folders

`symbiknow-start` lists where each kind of knowledge lives: `Projects / <Project>`, `Domains / <Domain>`, `Ideas`, `Thoughts`, `Me`, `People`, `Lessons` and `References`. Follow folders the library already uses before creating new ones.

## Inventory

`list_documents` lists ALL current originals, including unregistered, pending and unsupported files.

- It reads metadata, not passages. It proves storage, not searchable evidence or a semantic match.
- Follow `next_cursor` while `has_more`, including empty filtered pages.
- A changed library or changed filters means restarting from the first page.
- `folder` includes subfolders, and an empty string selects Unfiled.

## Taxonomy

`get_taxonomy` lists project ownership, folder placement, topics and readiness.

- These dimensions are independent. Moving a folder does not change project identity.
- Folder counts are for exact paths.
- Copy IDs and names into `list_documents` filters.

The first inventory or taxonomy read may return a preparation job. Poll `get_job`.

## History

`get_organization_history` shows retained corrections and manual placement for one document. A missing historical actor or date means unknown. Its order is not chronological.

## Organization is manual

Nothing organizes files automatically. A new file is Unfiled unless it is saved with `upload_folder` into a folder.

- Folders, groups and links saved earlier stay and keep working. A changed file drops the links and groups that cited its old text.
- `organization_status` is `not_evaluated` for a file nobody organized automatically, and `evaluated` for one whose folder, groups or links were saved earlier. A failed or pending status no longer exists.
- Do not tell the user a file is waiting for organization. Save new files into their folder, or ask where they want them.

## Placement

- `upload_folder` is the way to place new files in a folder from these tools.
- Other reorganizing, such as moving or renaming folders, happens in the user's browser app.
- Folder paths use `" / "` between levels.
