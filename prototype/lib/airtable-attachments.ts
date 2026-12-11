import {
  AttachmentError,
  attachmentType,
  type Attachment,
} from "./attachments.ts";

type AirtableFile = { filename: string; size: number; url: string };
type RecordData = {
  id: string;
  fields: { Task?: string[]; File?: AirtableFile[] };
};
export type AttachmentConfig = {
  base: string;
  tasks: string;
  attachments: string;
  fileField: string;
  token: string;
  excludeDeleted?: boolean;
};

export function attachmentConfig(
  env: NodeJS.ProcessEnv,
): AttachmentConfig | null {
  const base = env.AIRTABLE_BASE_ID?.trim() ?? "";
  const tasks = env.AIRTABLE_TASKS_TABLE_ID?.trim() ?? "";
  const attachments = env.AIRTABLE_ATTACHMENTS_TABLE_ID?.trim() ?? "";
  const fileField = env.AIRTABLE_ATTACHMENT_FILE_FIELD_ID?.trim() ?? "";
  const token = (env.AIRTABLE_ATTACHMENTS_TOKEN || env.AIRTABLE_TOKEN)?.trim() ?? "";
  if (
    !/^app[A-Za-z0-9]+$/.test(base) ||
    !/^tbl[A-Za-z0-9]+$/.test(tasks) ||
    !/^tbl[A-Za-z0-9]+$/.test(attachments) ||
    tasks === attachments ||
    !/^fld[A-Za-z0-9]+$/.test(fileField) ||
    !token
  )
    return null;
  return { base, tasks, attachments, fileField, token, excludeDeleted: Boolean(env.AIRTABLE_TOKEN) };
}

export function airtableAttachments(config: AttachmentConfig, request = fetch) {
  const root = `https://api.airtable.com/v0/${config.base}`;
  const table = `${root}/${config.attachments}`;
  async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
    const response = await request(url, {
      ...init,
      cache: "no-store",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
    });
    if (response.status === 404)
      throw new AttachmentError(404, "The Airtable record was not found.");
    if (!response.ok)
      throw new AttachmentError(
        502,
        "Airtable could not complete the attachment request.",
      );
    return response.json();
  }
  function metadata(record: RecordData): Attachment | null {
    const file = record.fields.File?.[0];
    if (!file) return null;
    const type = attachmentType(file.filename);
    return {
      id: record.id,
      name: file.filename,
      size: file.size,
      type: type?.[1] ?? "File",
      preview: type?.[2] ?? false,
    };
  }
  async function recordForTask(taskRecord: string, attachmentId: string) {
    const record = await api<RecordData>(`${table}/${attachmentId}`);
    if (!record.fields.Task?.includes(taskRecord) || !record.fields.File?.[0])
      throw new AttachmentError(404, "Attachment not found on this task.");
    return record;
  }
  return {
    async resolveTask(key: string) {
      const params = new URLSearchParams({
        filterByFormula: config.excludeDeleted ? `AND({Task ID}='${key}',NOT({Workspace Deleted}))` : `{Task ID}='${key}'`,
        maxRecords: "2",
      });
      const { records } = await api<{ records: RecordData[] }>(
        `${root}/${config.tasks}?${params}`,
      );
      if (records.length !== 1)
        throw new AttachmentError(
          409,
          "This task needs one matching record in the shared Airtable Tasks table.",
        );
      return records[0].id;
    },
    async list(taskRecord: string, key: string) {
      const result: Attachment[] = [];
      const params = new URLSearchParams({
        filterByFormula: `ARRAYJOIN({Task Key})='${key}'`,
      });
      let offset: string | undefined;
      do {
        if (offset) params.set("offset", offset);
        const page = await api<{ records: RecordData[]; offset?: string }>(
          `${table}?${params}`,
        );
        for (const record of page.records) {
          if (!record.fields.Task?.includes(taskRecord)) continue;
          const item = metadata(record);
          if (item) result.push(item);
        }
        offset = page.offset;
      } while (offset);
      return result;
    },
    async upload(taskRecord: string, name: string, bytes: ArrayBuffer) {
      const type = attachmentType(name)!;
      const record = await api<RecordData>(table, {
        method: "POST",
        body: JSON.stringify({ fields: { Task: [taskRecord] } }),
      });
      try {
        await api(
          `https://content.airtable.com/v0/${config.base}/${record.id}/${config.fileField}/uploadAttachment`,
          {
            method: "POST",
            body: JSON.stringify({
              filename: name,
              contentType: type[0],
              file: Buffer.from(bytes).toString("base64"),
            }),
          },
        );
      } catch (error) {
        // A network failure can occur after Airtable accepted the upload. Preserve the record for reconciliation.
        if (error instanceof AttachmentError) {
          const latest = await api<RecordData>(`${table}/${record.id}`).catch(
            () => null,
          );
          if (latest && !latest.fields.File?.length)
            await api(`${table}/${record.id}`, { method: "DELETE" }).catch(
              () => {},
            );
        }
        throw error;
      }
    },
    async remove(taskRecord: string, attachmentId: string) {
      await recordForTask(taskRecord, attachmentId);
      await api(`${table}/${attachmentId}`, { method: "DELETE" });
    },
    async read(taskRecord: string, attachmentId: string, download: boolean) {
      const record = await recordForTask(taskRecord, attachmentId);
      const file = record.fields.File![0];
      const url = new URL(file.url);
      if (
        url.protocol !== "https:" ||
        !url.hostname.endsWith(".airtableusercontent.com") ||
        url.port ||
        url.username ||
        url.password
      )
        throw new AttachmentError(
          502,
          "Airtable returned an unsupported download address.",
        );
      const response = await request(url, {
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok || !response.body)
        throw new AttachmentError(502, "The attachment could not be read.");
      const type = attachmentType(file.filename);
      // Stream downloads. Open only supported image/PDF formats in the browser.
      const disposition = !download && type?.[2] ? "inline" : "attachment";
      const name = encodeURIComponent(file.filename.toWellFormed()).replace(
        /['()*]/g,
        (c) => "%" + c.charCodeAt(0).toString(16),
      );
      return new Response(response.body, {
        headers: {
          "Content-Type": type?.[0] ?? "application/octet-stream",
          "Content-Disposition": `${disposition}; filename*=UTF-8''${name}`,
          "Content-Security-Policy": "sandbox; default-src 'none'",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    },
  };
}
