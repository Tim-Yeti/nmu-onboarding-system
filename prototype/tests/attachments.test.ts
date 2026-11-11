import { test } from "node:test";
import assert from "node:assert/strict";
import { airtableAttachments } from "../lib/airtable-attachments.ts";
import { attachmentHandler } from "../lib/attachment-handler.ts";
import { MAX_ATTACHMENT_BYTES } from "../lib/attachments.ts";

const config = {
  base: "appTest",
  tasks: "tblTasks",
  attachments: "tblFiles",
  fileField: "fldFile",
  token: "synthetic",
};
const team = new Set(["first@example.invalid", "second@example.invalid"]);
const origin = "https://workspace.example.invalid";
const endpoint = origin + "/api/task-attachments?task=project-step";
const pdf = "%PDF-1.7 example";

test("upload, open, download and remove a shared file across independent sessions", async () => {
  type Row = {
    id: string;
    fields: {
      Task: string[];
      File?: { filename: string; size: number; url: string }[];
    };
  };
  const records = new Map<string, Row>();
  const contents = new Map<string, string>();
  let downloadReads = 0;
  let sequence = 0;
  const fake: typeof fetch = async (input, options) => {
    const url = new URL(String(input));
    if (url.hostname.endsWith(".airtableusercontent.com")) {
      assert.equal(new Headers(options?.headers).has("Authorization"), false);
      assert.equal(options?.redirect, "error");
      const id = url.pathname.split("/")[1];
      return new Response(contents.get(id));
    }
    assert.equal(
      new Headers(options?.headers).get("Authorization"),
      "Bearer synthetic",
    );
    const parts = url.pathname.split("/");
    if (url.hostname === "content.airtable.com") {
      assert.deepEqual(parts.slice(2), [
        "appTest",
        "recFile1",
        "fldFile",
        "uploadAttachment",
      ]);
      const { filename, file, contentType } = JSON.parse(String(options?.body));
      assert.equal(contentType, "application/pdf");
      const raw = Buffer.from(file, "base64").toString();
      contents.set(parts[3], raw);
      records.get(parts[3])!.fields.File = [
        {
          filename,
          size: raw.length,
          url: "https://v5.airtableusercontent.com/recFile1/stale",
        },
      ];
      return Response.json({});
    }
    if (parts[3] === "tblTasks") {
      const formula = url.searchParams.get("filterByFormula");
      const id =
        formula === "{Task ID}='project-step'"
          ? "recTask"
          : formula === "{Task ID}='other-task'"
            ? "recOther"
            : null;
      return Response.json({ records: id ? [{ id, fields: {} }] : [] });
    }
    if (options?.method === "POST") {
      const record = {
        id: `recFile${++sequence}`,
        ...JSON.parse(String(options.body)),
      };
      records.set(record.id, record);
      return Response.json(record);
    }
    if (!parts[4]) {
      assert.equal(
        url.searchParams.get("filterByFormula"),
        "ARRAYJOIN({Task Key})='project-step'",
      );
      return Response.json({ records: [...records.values()] });
    }
    const record = records.get(parts[4]);
    if (!record) return Response.json({}, { status: 404 });
    if (options?.method === "DELETE") {
      records.delete(parts[4]);
      contents.delete(parts[4]);
      return Response.json({ deleted: true });
    }
    if (record.fields.File?.length)
      record.fields.File[0].url = `https://v5.airtableusercontent.com/${record.id}/fresh-${++downloadReads}`;
    return Response.json(record);
  };
  const first = attachmentHandler(
    async () => "first@example.invalid",
    team,
    airtableAttachments(config, fake),
  );
  const second = () =>
    attachmentHandler(
      async () => "SECOND@example.invalid",
      team,
      airtableAttachments(config, fake),
    );
  const send = (
    handler: typeof first,
    url: string,
    method = "GET",
    body?: BodyInit,
  ) => handler(new Request(url, { method, headers: { origin }, body }));
  assert.equal(
    (await send(first, endpoint + "&name=handbook.pdf", "POST", pdf)).status,
    201,
  );
  const list = await (await send(second(), endpoint)).json();
  assert.deepEqual(list, [
    {
      id: "recFile1",
      name: "handbook.pdf",
      type: "PDF",
      size: pdf.length,
      preview: true,
    },
  ]);
  const file = endpoint + "&file=recFile1";
  const open = await send(second(), file);
  assert.match(open.headers.get("Content-Disposition")!, /^inline;/);
  assert.equal(open.headers.get("Content-Type"), "application/pdf");
  assert.equal(await open.text(), pdf);
  const download = await send(second(), file + "&download=1");
  assert.match(download.headers.get("Content-Disposition")!, /^attachment;/);
  assert.equal(await download.text(), pdf);
  assert.equal(downloadReads, 2);
  assert.equal(
    (await send(second(), file.replace("project-step", "other-task"), "DELETE"))
      .status,
    404,
  );
  assert.equal((await send(second(), file, "DELETE")).status, 200);
  assert.deepEqual(await (await send(first, endpoint)).json(), []);
  assert.equal((await send(first, file)).status, 404);
});

test("rejects unsigned, unauthorized, cross-origin, unsupported and oversized requests", async () => {
  const neverFetch: typeof fetch = async () => {
    throw Error("Unexpected Airtable request");
  };
  const store = airtableAttachments(config, neverFetch);
  const run = (email: string | null, request: Request) =>
    attachmentHandler(async () => email, team, store)(request);
  const user = "first@example.invalid";
  assert.equal((await run(null, new Request(endpoint))).status, 401);
  assert.equal(
    (await run("outside@example.invalid", new Request(endpoint))).status,
    403,
  );
  assert.equal(
    (
      await attachmentHandler(
        async () => user,
        team,
        null,
      )(new Request(endpoint))
    ).status,
    503,
  );
  assert.equal(
    (
      await run(
        user,
        new Request(endpoint + "&file=recFile1", {
          method: "DELETE",
          headers: { origin: "https://other.example.invalid" },
        }),
      )
    ).status,
    403,
  );
  const upload = (name: string, body: BodyInit) =>
    run(
      user,
      new Request(endpoint + "&name=" + name, {
        method: "POST",
        headers: { origin },
        body,
      }),
    );
  assert.equal((await upload("script.html", "<script></script>")).status, 400);
  assert.equal((await upload("empty.pdf", "")).status, 400);
  assert.equal(
    (await upload("large.pdf", new Uint8Array(MAX_ATTACHMENT_BYTES + 1)))
      .status,
    413,
  );
});
