import {
  attachmentType,
  MAX_ATTACHMENT_BYTES,
  type Attachment,
} from "./attachments.ts";

type DemoAttachment = Attachment & { taskId: string; blob: Blob };
const database = "nmu-public-demo-attachments";

export function demoAttachments(storage: IDBFactory = indexedDB) {
  async function transaction<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = storage.open(database, 1);
      request.onupgradeneeded = () => {
        request.result
          .createObjectStore("files", { keyPath: "id" })
          .createIndex("task", "taskId");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction("files", mode);
        const request = operation(tx.objectStore("files"));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () =>
          reject(
            tx.error ?? new Error("Demo storage operation was interrupted."),
          );
      });
    } finally {
      db.close();
    }
  }

  return {
    list(taskId: string): Promise<DemoAttachment[]> {
      return transaction("readonly", (store) =>
        store.index("task").getAll(taskId),
      );
    },
    async upload(taskId: string, file: File) {
      const name = file.name.trim();
      const format = attachmentType(name);
      if (
        !name ||
        name.length > 240 ||
        /[\\/\u0000-\u001f\u007f]/.test(name) ||
        !format
      )
        throw new Error("Select a supported PDF, Word, Excel, or image file.");
      if (!file.size) throw new Error("Choose a nonempty file first.");
      if (file.size > MAX_ATTACHMENT_BYTES)
        throw new Error("Files must be 4 MiB or smaller.");
      const item: DemoAttachment = {
        id: crypto.randomUUID(),
        taskId,
        name,
        size: file.size,
        type: format[1],
        preview: format[2],
        blob: file.slice(0, file.size, format[0]),
      };
      await transaction("readwrite", (store) => store.add(item));
    },
    async remove(taskId: string, id: string) {
      await transaction("readwrite", (store) => {
        const request = store.get(id);
        request.onsuccess = () => {
          if (request.result?.taskId === taskId) store.delete(id);
        };
        return request;
      });
    },
    async clear() {
      await transaction("readwrite", (store) => store.clear());
    },
  };
}
