---
name: symbiknow-transferring
description: Gives the steps for uploading folders, downloading folders as ZIP files, and reading large originals in byte ranges from Symbiknow. Use before calling upload_folder, download_folder, or download.
---

# Transferring

## Upload a folder

Call `upload_folder` with a destination `folder` and 1–32 files per call. Each file has `relative_path` and `content_base64`.

- One folder `request_id` UUID spans all batches and chunks.
- Each relative path gets a stable file identity.
- Subfolders become manual folder assignments.
- Updates need `document_id` and `expected_version`.
- Check both `stored` and `folder_assigned` for every file, because batches may partly succeed.
- Retry identical requests to finish missing work.

## Download a folder

Call `download_folder` with the exact folder. It includes subfolders, up to 1,000 files and 1 GiB of originals.

1. The first call prepares a job. Read its first range with `get_job`.
2. Reuse `transfer_id` and `folder` for every later `offset`.
3. Verify the ZIP `sha256`.

The snapshot lasts ten minutes and pins versions, even if the library changes later. Filenames alone never select overwrite targets.

## Download a file

- Each range is at most 256 KiB.
- Pin the version from the first response for later ranges.
- Verify the whole-file `sha256`.
- Older originals may first return a preparation job pinned to a version. Poll `get_job`.
- `length=1` with `history=true` is a cheap way to read metadata, versions and indexing status.
