import {
  AttachmentError,
  attachmentType,
  MAX_ATTACHMENT_BYTES,
} from "./attachments.ts";
import type { airtableAttachments } from "./airtable-attachments.ts";

export function attachmentHandler(
  authenticate: () => Promise<string | null | undefined>,
  allowed: ReadonlySet<string>,
  store: ReturnType<typeof airtableAttachments> | null,
) {
  const json = (value: unknown, status = 200) =>
    Response.json(value, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  return async (request: Request) => {
    try {
      const email = (await authenticate())?.trim().toLowerCase();
      if (!email)
        throw new AttachmentError(
          401,
          "Sign in with Google to access shared files.",
        );
      if (!allowed.has(email))
        throw new AttachmentError(
          403,
          "This account is not authorized to access team files.",
        );
      if (!store)
        throw new AttachmentError(
          503,
          "Shared file storage has not been configured.",
        );
      const url = new URL(request.url);
      const key = url.searchParams.get("task") ?? "";
      const id = url.searchParams.get("file");
      if (
        !/^[a-zA-Z0-9_-]{1,160}$/.test(key) ||
        (id !== null && !/^rec[a-zA-Z0-9]+$/.test(id))
      )
        throw new AttachmentError(
          400,
          "Invalid task or attachment identifier.",
        );
      if (
        request.method !== "GET" &&
        request.headers.get("origin") !== url.origin
      )
        throw new AttachmentError(
          403,
          "Open Task Details to change attachments.",
        );
      if (request.method === "POST") {
        const name = (url.searchParams.get("name") ?? "").trim();
        if (
          !name ||
          name.length > 240 ||
          /[\\/\u0000-\u001f\u007f]/.test(name) ||
          !attachmentType(name)
        )
          throw new AttachmentError(
            400,
            "Select a supported PDF, Word, Excel, or image file.",
          );
        if (
          Number(request.headers.get("content-length")) > MAX_ATTACHMENT_BYTES
        )
          throw new AttachmentError(413, "Files must be 4 MiB or smaller.");
        const reader = request.body?.getReader();
        if (!reader) throw new AttachmentError(400, "Select a nonempty file.");
        const chunks: Uint8Array[] = [];
        let size = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > MAX_ATTACHMENT_BYTES) {
            await reader.cancel();
            throw new AttachmentError(413, "Files must be 4 MiB or smaller.");
          }
          chunks.push(value);
        }
        if (!size) throw new AttachmentError(400, "Select a nonempty file.");
        const bytes = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
          bytes.set(chunk, offset);
          offset += chunk.length;
        }
        await store.upload(await store.resolveTask(key), name, bytes.buffer);
        return json({ uploaded: true }, 201);
      }
      const task = await store.resolveTask(key);
      if (request.method === "GET")
        return id
          ? await store.read(task, id, url.searchParams.get("download") === "1")
          : json(await store.list(task, key));
      if (request.method === "DELETE" && id) {
        await store.remove(task, id);
        return json({ deleted: true });
      }
      return json({ error: "Unsupported attachment request." }, 400);
    } catch (error) {
      if (error instanceof AttachmentError)
        return json({ error: error.message }, error.status);
      return json(
        { error: "Shared attachments are temporarily unavailable." },
        502,
      );
    }
  };
}
