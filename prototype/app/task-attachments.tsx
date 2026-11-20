"use client";

import { Paperclip, Upload, Download, ExternalLink } from "lucide-react";

import { demoAttachments } from "@/lib/demo-attachments";
import { useEffect, useId, useRef, useState } from "react";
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
  demo,
}: {
  taskId: string;
  signedIn: boolean;
  demo: boolean;
}) {
  const [files, setFiles] = useState<
    (Attachment & { localUrl?: string })[] | null
  >(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<Attachment | null>(null);
  const [version, setVersion] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const selectionId = useId();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    if (!signedIn && !demo) return;
    const controller = new AbortController();
    const urls: string[] = [];
    const load = async () => {
      if (!demo)
        return checked(
          await fetch(endpoint(taskId), {
            cache: "no-store",
            signal: controller.signal,
          }),
        );
      const saved = await demoAttachments().list(taskId);
      if (controller.signal.aborted) return [];
      return saved.map(({ blob, ...file }) => {
        const localUrl = URL.createObjectURL(blob);
        urls.push(localUrl);
        return { ...file, localUrl };
      });
    };
    load()
      .then((result) => {
        if (controller.signal.aborted) return;
        setFiles(result);
        setLoadError("");
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setLoadError(reason.message);
      });
    return () => {
      controller.abort();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [taskId, signedIn, demo, version]);

  async function change(operation: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await operation();
      setPendingRemoval(null);
      setSelectedFile(null);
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
      <h3><Paperclip size={17} aria-hidden="true" />File attachments</h3>
      {demo && <p className="muted">Demo files are saved in this browser.</p>}
      {!signedIn && !demo && (
        <p className="muted">
          Sign in with an authorized Google account to access shared files.
        </p>
      )}
      {(signedIn || demo) && loadError && <p role="status">{loadError}</p>}
      {(signedIn || demo) && !loadError && files === null && (
        <p role="status">Loading files…</p>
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
                        href={
                          file.localUrl ?? endpoint(taskId, { file: file.id })
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink size={14} aria-hidden="true" />Open
                      </a>
                    )}
                    <a
                      href={
                        file.localUrl ??
                        endpoint(taskId, { file: file.id, download: "1" })
                      }
                      download={file.localUrl ? file.name : undefined}
                    >
                      <Download size={14} aria-hidden="true" />Download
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
                    void change(async () => {
                      if (demo)
                        return demoAttachments().remove(
                          taskId,
                          pendingRemoval.id,
                        );
                      return checked(
                        await fetch(
                          endpoint(taskId, { file: pendingRemoval.id }),
                          { method: "DELETE" },
                        ),
                      );
                    })
                  }
                >
                  Confirm removal
                </button>
              </div>
            </div>
          ) : (
            <div className="template-actions">
              <input
                ref={input}
                type="file"
                accept={attachmentAccept}
                hidden
                disabled={busy}
                onChange={(event) => {
                  setSelectedFile(event.currentTarget.files?.[0] ?? null);
                  setError("");
                }}
              />
              <button
                type="button"
                className="secondary"
                aria-describedby={selectionId}
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                Choose file
              </button>
              <span
                id={selectionId}
                className="attachment-selection muted"
                role="status"
              >
                {selectedFile?.name ?? "No file selected"}
              </span>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  const file = selectedFile;
                  if (!file || !file.size) {
                    setError("Choose a nonempty file first.");
                    return;
                  }
                  if (file.size > MAX_ATTACHMENT_BYTES) {
                    setError("Files must be 4 MiB or smaller.");
                    return;
                  }
                  void change(async () => {
                    if (demo) return demoAttachments().upload(taskId, file);
                    return checked(
                      await fetch(endpoint(taskId, { name: file.name }), {
                        method: "POST",
                        body: file,
                      }),
                    );
                  });
                }}
              >
                <Upload size={15} aria-hidden="true" />Upload file
              </button>
              <small>
                PDF, Word, Excel, PNG, JPEG, GIF, or WebP. Up to 4 MiB per file.
              </small>
            </div>
          )}
        </>
      )}
      {busy && <p role="status">Updating files…</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
