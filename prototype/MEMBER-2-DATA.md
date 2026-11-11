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

Attachments are deferred until the shared backend supports uploads, access control, and deletion. Airtable attachment fields or approved file storage can supply that capability. Browser storage does not sync across devices.
