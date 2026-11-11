"use client";

import { useEffect, useRef, useState } from "react";
import {
  attachmentAccept,
  MAX_ATTACHMENT_BYTES,
  type Attachment,
} from "@/lib/attachments";

function endpoint(taskId: string, fields: Record<string, string> = {}) {
  return `/api/task-attachments?${new URLSearchParams({ task: taskId, ...fields })}`;
}

async function checked(response: Response) {
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || "Shared files could not be loaded.");
  }
  return response.json();
}

export default function TaskAttachments({
  taskId,
  signedIn,
}: {
  taskId: string;
  signedIn: boolean;
}) {
  const [files, setFiles] = useState<Attachment[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<Attachment | null>(null);
  const [version, setVersion] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    fetch(endpoint(taskId), { cache: "no-store", signal: controller.signal })
      .then(checked)
      .then((result) => {
        if (controller.signal.aborted) return;
        setFiles(result);
        setLoadError("");
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setLoadError(reason.message);
      });
    return () => controller.abort();
  }, [taskId, signedIn, version]);

  async function change(url: string, options: RequestInit) {
    setBusy(true);
    setError("");
    try {
      await checked(await fetch(url, options));
      setPendingRemoval(null);
      if (input.current) input.current.value = "";
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The attachment could not be changed.",
      );
    } finally {
      setVersion((current) => current + 1);
      setBusy(false);
    }
  }

  return (
    <section className="task-attachments">
      <h3>File attachments</h3>
      {!signedIn && (
        <p className="muted">
          Sign in with an authorized Google account to access shared files.
        </p>
      )}
      {signedIn && loadError && <p role="status">{loadError}</p>}
      {signedIn && !loadError && files === null && (
        <p role="status">Loading shared files…</p>
      )}
      {files && !loadError && (
        <>
          {files.length ? (
            <ul>
              {files.map((file) => (
                <li key={file.id}>
                  <span>
                    <strong>{file.name}</strong>
                    <small>{file.type}</small>
                  </span>
                  <div className="template-actions">
                    {file.preview && (
                      <a
                        href={endpoint(taskId, { file: file.id })}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open
                      </a>
                    )}
                    <a
                      href={endpoint(taskId, { file: file.id, download: "1" })}
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      className="secondary"
                      disabled={busy || !!pendingRemoval}
                      onClick={() => {
                        setError("");
                        setPendingRemoval(file);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No files attached.</p>
          )}
          {pendingRemoval ? (
            <div role="group" aria-label="Confirm attachment removal">
              <p>
                Remove <strong>{pendingRemoval.name}</strong> from this task?
              </p>
              <div className="template-actions">
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => setPendingRemoval(null)}
                >
                  Keep file
                </button>
                <button
                  type="button"
                  className="danger"
                  disabled={busy}
                  onClick={() =>
                    void change(endpoint(taskId, { file: pendingRemoval.id }), {
                      method: "DELETE",
                    })
                  }
                >
                  Confirm removal
                </button>
              </div>
            </div>
          ) : (
            <div className="template-actions">
              <label>
                Choose file
                <input
                  ref={input}
                  type="file"
                  accept={attachmentAccept}
                  disabled={busy}
                />
              </label>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  const file = input.current?.files?.[0];
                  if (!file || !file.size) {
                    setError("Choose a nonempty file first.");
                    return;
                  }
                  if (file.size > MAX_ATTACHMENT_BYTES) {
                    setError("Files must be 4 MiB or smaller.");
                    return;
                  }
                  void change(endpoint(taskId, { name: file.name }), {
                    method: "POST",
                    body: file,
                  });
                }}
              >
                Upload file
              </button>
              <small>
                PDF, Word, Excel, PNG, JPEG, GIF, or WebP. Up to 4 MiB per file.
              </small>
            </div>
          )}
        </>
      )}
      {busy && <p role="status">Updating shared files…</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
