import { test } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { demoAttachments } from "../lib/demo-attachments.ts";
import { MAX_ATTACHMENT_BYTES } from "../lib/attachments.ts";

test("demo files survive reopening storage and retain bytes for preview and download", async () => {
  const database = new IDBFactory();
  const content = "%PDF-1.7\nDemo file";
  await demoAttachments(database).upload(
    "demo-task",
    new File([content], "handbook.pdf"),
  );
  const reopened = demoAttachments(database);
  const [file] = await reopened.list("demo-task");
  assert.equal(file.name, "handbook.pdf");
  assert.equal(file.type, "PDF");
  assert.equal(file.preview, true);
  assert.equal(file.blob.type, "application/pdf");
  assert.equal(await file.blob.text(), content);
  const url = URL.createObjectURL(file.blob);
  try {
    const response = await fetch(url);
    assert.equal(response.headers.get("content-type"), "application/pdf");
    assert.equal(await response.text(), content);
  } finally {
    URL.revokeObjectURL(url);
  }
  assert.deepEqual(await reopened.list("another-task"), []);
  await reopened.remove("another-task", file.id);
  assert.equal((await reopened.list("demo-task")).length, 1);
  await reopened.remove("demo-task", file.id);
  assert.deepEqual(await demoAttachments(database).list("demo-task"), []);
});

test("demo storage validates files and clears only its own attachments on reset", async () => {
  const database = new IDBFactory();
  const store = demoAttachments(database);
  await assert.rejects(
    store.upload("demo-task", new File(["text"], "page.html")),
    /supported/,
  );
  await assert.rejects(
    store.upload("demo-task", new File([], "empty.pdf")),
    /nonempty/,
  );
  await assert.rejects(
    store.upload(
      "demo-task",
      new File([new Uint8Array(MAX_ATTACHMENT_BYTES + 1)], "big.pdf"),
    ),
    /4 MiB/,
  );
  await store.upload("demo-task", new File(["demo document"], "material.docx"));
  const [office] = await store.list("demo-task");
  assert.equal(office.preview, false);
  assert.equal(office.type, "Word");
  await store.clear();
  assert.deepEqual(await store.list("demo-task"), []);
});
