import { useRef, useState } from "react";
import { tNow as t } from "../../shared/words";
import { indexingLabel, isImage, uploadFile, type Doc, type Library, type UploadReceipt } from "../../shared/api/client";

export type Transfer = {
  file: File;
  id: string;
  percent: number;
  state: string;
  error?: string;
  actionError?: string;
  options?: { id: string; expected: string };
  /** The folder a new file goes into when it is added ("" or none: unfiled). */
  folder?: string;
  /** Images wait for one before uploading: search reads text only. */
  description?: string;
  document?: UploadReceipt;
};

export const NEEDS_DESCRIPTION = "Describe this image to upload it";

/** Owns the uploads: one request per file, the receipt it answers, and a retry for a failed one. */
export function useTransfers(options: {
  limits: Pick<Library, "max_file_bytes">;
  onStored: (doc: Doc, updating: boolean) => Promise<void>;
  /** The folder the person is looking at: new files are saved there. */
  folder?: () => string | undefined;
}) {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const latest = useRef(options);
  latest.current = options;
  const queue = useRef(Promise.resolve());
  const patch = (id: string, value: Partial<Transfer>) =>
    setTransfers(rows => rows.map(row => row.id === id ? { ...row, ...value } : row));

  async function transfer(item: Transfer) {
    patch(item.id, { error: undefined, actionError: undefined, state: "Uploading" });
    let doc: UploadReceipt;
    try {
      doc = await uploadFile(item.file, percent => patch(item.id, { percent }),
        { ...item.options, folder: item.folder, description: item.description }, latest.current.limits);
    } catch (error) {
      patch(item.id, { state: "Failed", error: (error as Error).message });
      return;
    }
    patch(item.id, { document: doc, percent: 100, state: indexingLabel(doc.status) });
    try {
      await latest.current.onStored(doc, !!item.options);
    } catch (error) {
      patch(item.id, { actionError: t("useTransfers.storedRefreshFailed", { message: (error as Error).message }) });
    }
  }
  function enqueue(items: Transfer[]) {
    queue.current = queue.current.then(async () => {
      for (const item of items) await transfer(item);
    });
  }
  function addFiles(files: File[], updating?: Doc) {
    const items: Transfer[] = files.map(file => ({
      file, id: crypto.randomUUID(), percent: 0,
      state: isImage(file.name, file.type) ? NEEDS_DESCRIPTION : "Queued",
      options: updating ? { id: updating.document_id, expected: updating.version } : undefined,
      folder: updating ? undefined : latest.current.folder?.(),
    }));
    setTransfers(rows => [...rows, ...items]);
    enqueue(items.filter(item => item.state === "Queued"));
  }
  function describe(item: Transfer, description: string) {
    const text = description.trim();
    if (!text) return;
    patch(item.id, { description: text, state: "Queued" });
    enqueue([{ ...item, description: text }]);
  }
  function retry(item: Transfer) {
    patch(item.id, { state: "Queued", error: undefined });
    enqueue([item]);
  }
  return { transfers, addFiles, retry, describe,
    forgetDocument: (id: string) => setTransfers(rows => rows.filter(row => row.document?.document_id !== id)),
    dismiss: (id: string) => setTransfers(rows => rows.filter(row => row.id !== id)),
  };
}
