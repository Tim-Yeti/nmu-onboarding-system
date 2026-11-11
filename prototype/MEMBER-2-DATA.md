# Member 2 data handoff

The workspace uses the same browser storage keys and schema version as before. Older records receive the built-in templates on load. New fields are optional for compatibility. The demo and each signed-in account have separate browser storage.

| Record | Fields and relationships |
| --- | --- |
| Template | Existing Profile: stable ID, name, program type, ordered steps |
| Template step | Stable ID within template, name, description, role, signed day offset, phase, optional prerequisite step ID |
| Program | Existing profileId references the selected template. templateName snapshots its name at program creation. |
| Project task | Existing independent task ID, programId, stepId, copied description and role, due date, phase, owner, status, notes and prerequisite task IDs |
| Instructor | Optional task instructor object with name. Map to a text field initially or a linked instructor record once available. |
| Resources | Optional task resourceUrls array of absolute HTTP/HTTPS URLs. Store as linked resource records or newline-separated URLs. |
| Completion | Optional completedAt in UTC ISO 8601 and completedBy as user ID. Clear both on reopening. A later completion writes a new timestamp. |

The browser adapter in lib/workspace-data.ts exposes load and save. An Airtable adapter should use server-side requests and asynchronous load and mutation operations. Keep the task and template transformations in lib/model.ts and lib/member2.ts. Required operations are list/upsert templates and steps, create a program with its task snapshot, create/update/delete a task, and remove prerequisite references on deletion. Commit program creation and task generation together or make retries idempotent using stable IDs. Template edits must never rewrite existing project tasks.

## Shared task attachments

The API uses a native Airtable attachment field. Resource links stay in task details as a separate section. No file bytes are stored in browser storage. The base must contain the task record before it can accept an upload.

Agree on these fields with the Airtable integration owner:

- **Tasks** table with a unique **Task ID** single-line text field. Use the stable application `Task.id` from the task record (for example, a seeded task ID or the same ID persisted by the shared task backend). The server requires exactly one matching row.
- **Task Attachments** table with an autonumber primary field, a **Task** link to exactly one record in Tasks, a **Task Key** lookup of the linked record's **Task ID**, and a **File** attachment field. Store one file per attachment row. Separate rows let people add or remove different files without replacing a shared attachment array.
- The task deletion workflow in the shared backend should reconcile linked attachment rows. The local demo task delete does not remove records in Airtable. If an upload times out, review any empty attachment rows in Airtable before retrying.

Use a test base or test tables first. Configure the base, table, and File field IDs and a server-only personal access token with record read/write scopes for that base. The exact variable names are in `.env.example`. The app has verified Google sign-in and a comma-separated `ATTACHMENT_TEAM_EMAILS` list of accounts permitted to read, upload, and remove files on **all** mapped tasks. Use this team-wide policy only where everyone on the list should have those permissions. A shared backend with per-task permissions should check membership and write access for the selected task on every operation. Browser demo role switches never grant attachment access.

Airtable persists the bytes. The application checks the signed-in account and the task/attachment relationship and reads a fresh Airtable download URL for each open or download. No Airtable URL or token is sent to the browser. PDF and supported images have an Open option. Office files are downloaded for opening in their native apps. Uploads are limited to 4 MiB.

The attachment API has tests with a simulated Airtable service, including separate authorized accounts. Live verification requires the mapped task to be visible in both accounts' workspaces, and a real test base and deployment with Google sign-in. Until the shared task backend is connected, tasks created locally are browser-only. The attachment integration does not make those tasks visible on a second device.

## Program and template management

Program records can include an optional Region alongside State and City. Keep legacy blank locations and derive filter choices from the saved records. Program edits preserve the original template reference, task IDs and deadlines, including when Day 1 changes. Template deletion only removes the saved template. Program deletion removes its local tasks and activity and clears references to those tasks from surviving dependencies.

When integrating shared program deletion, apply the equivalent cleanup on the server, including the linked attachment records for deleted tasks. Local program deletion does not mutate shared Airtable records.

The public `/demo` stores test files in a separate IndexedDB database in the current browser. File bytes stay there across reloads. The UI creates temporary browser URLs from those bytes for opening and downloading. Reset Demo Data clears this database. The public demo has no attachment upload route. The signed-in workspace continues using the authenticated Airtable route above.
