# No More Under — Program Workspace

UW INFO 492 capstone handoff, Team 2. A Next.js application for coordinating swim programs, assigned tasks, reusable templates, reminders and archive history.

## Resources and entry points

- [GitHub source](https://github.com/Tim-Yeti/nmu-onboarding-system)
- [Sign in to the shared workspace](https://nmu-feedback-demo.vercel.app/)
- [Public browser-local demo](https://nmu-feedback-demo.vercel.app/demo)
- [Airtable handoff/development base](https://airtable.com/appHk3mLuAEK01Bbu/shrjwTxoPM1sKLxf5)

The root route `/` uses Google sign-in. When Airtable is configured, it reads and saves the shared workspace in Airtable. Access requires an active Users record whose email matches the signed-in Google account. Admin users manage membership and permissions. Staff can update their assigned active tasks. External Partners receive only assigned tasks in their permitted projects.

The public `/demo` route remains available for testing with simulated roles. Its changes stay in that browser's localStorage, with demo attachments in IndexedDB. It combines fictional sample programs and a checked-in snapshot in `prototype/data/airtable-demo.json`. It does not write to the shared Airtable base. Confirm the supplied sample snapshot is approved for public sharing before distributing a deployment.

The linked Airtable base is the team’s handoff base. On December 10, the team removed its newly created test programs, tasks, files and activity/history records. The team deliberately retained the course-provided Seattle University sample Session, its 141 Work records, and two example.com users as reference examples illustrating the template relationships and workflow. These are sample records, and do not represent a clean, empty operational database. The two templates and 141 reusable Steps are preserved. The shared link and Copy base entry were verified. No Airtable automations were configured in the copy when inspected. NMU can copy this base into its own workspace and remove the reference examples before operational use.

## Architecture

| Layer | Implementation |
| --- | --- |
| UI | Next.js App Router, React 19, TypeScript, Tailwind CSS, custom CSS and Lucide icons |
| Server | Next.js server components and route handlers |
| Authentication | Auth.js (`next-auth` v5 beta), Google verified email, JWT sessions lasting eight hours |
| Shared workspace | Airtable, accessed through server-side APIs |
| Shared files | Separate Airtable attachment table, linked to Work records |
| Public demo | Browser localStorage and IndexedDB |
| Hosting | Vercel, application root `prototype` |
| Automations | No scheduled email, push notifications or background Airtable automation required |

Exact package versions are pinned in `prototype/package-lock.json`. Use `npm ci`.

### Source map

- `prototype/app/workspace.tsx` contains the workspace and shared task editor.
- `prototype/app/page.tsx` provides sign-in and the shared workspace.
- `prototype/app/demo/page.tsx` builds the public demo seed.
- `prototype/app/api/workspace/route.ts` authenticates, authorizes and saves shared workspace changes.
- `prototype/lib/airtable-workspace.ts` maps Airtable records, checks access and persists changes.
- `prototype/app/api/task-attachments/route.ts` checks membership and task permissions for shared files.
- `prototype/scripts/setup-airtable.mjs` adds the integration schema and initial administrators.
- `prototype/lib/` contains task rules, storage, filtering, history and Airtable adapters.
- `prototype/components/`, `prototype/tests/` and `prototype/public/brand/` contain shared UI, tests and image assets.

## Deploy from scratch using NMU-owned accounts

### 1. Copy the repository

Create or select an NMU-owned GitHub account or organization. The source repository is public and can be viewed or copied without an invitation. Create an empty receiving repository, then copy the source with Git, replacing the uppercase placeholders.

```sh
git clone https://github.com/Tim-Yeti/nmu-onboarding-system.git
cd nmu-onboarding-system
git remote rename origin student-source
git remote add origin https://github.com/NMU-ACCOUNT/NMU-REPOSITORY.git
git push -u origin main
```

The receiving repository must contain this README, `prototype/package.json` and its lockfile. NMU should own the repository, hosting project, Google Cloud project, Airtable base and credentials. The existing team URLs are for evaluation during handoff.

### 2. Install and verify the public demo

Install Node.js 24 and npm. From the repository root run:

```sh
cd prototype
npm ci
npm test
npm run build
npm run test:auth
npm start
```

Open `http://127.0.0.1:3000/demo`. No environment variables are needed for the public demo. For development, use `npm run dev`. The start scripts bind to `127.0.0.1`.

### 3. Copy and initialize Airtable

1. Open the Airtable handoff link, click **Copy base**, and select an NMU-owned workspace. Preserve templates, Steps, relationships and integration fields. Clean sample records before operational use.
2. Create an Airtable personal access token under an NMU-controlled maintainer account. Restrict access to the receiving base. Setup requires `data.records:read`, `data.records:write`, `schema.bases:read` and `schema.bases:write`.
3. Copy `prototype/.env.example` to `prototype/.env.local`. Set `AIRTABLE_TOKEN`, the copied base's `AIRTABLE_BASE_ID`, and comma-separated initial administrator emails in `AIRTABLE_ADMIN_EMAILS`.
4. From `prototype`, run the setup command below. It adds missing integration fields/tables and creates or updates the listed administrators. It preserves existing sample records. Running it again deliberately restores administrator access for the listed emails.

```sh
node --env-file=.env.local scripts/setup-airtable.mjs
```

5. The script prints `AIRTABLE_TASKS_TABLE_ID`, `AIRTABLE_ATTACHMENTS_TABLE_ID` and `AIRTABLE_ATTACHMENT_FILE_FIELD_ID`. Add these IDs to `.env.local` and the Vercel environment configuration.
6. After schema setup, the runtime token needs record read/write access. Schema permissions are needed again if setup is rerun for missing fields.

Use IDs from NMU's copied base. The script expects the course schema table names `Users`, `Session`, `Work`, `Template List`, `Steps`, `Site`, `Region`, `Roles` and `Instructors`. Existing field spellings, including `Dependancies`, are used by the adapter.

### 4. Create an NMU-owned Vercel project

1. Create/use an NMU-owned Vercel account or team and connect the receiving GitHub repository.
2. Create a Next.js project. Set **Root Directory** to `prototype`, **Production Branch** to `main`, and Node.js to 24.
3. Use `npm ci` as the install command and `npm run build` as the build command. Keep the default Next.js output directory.
4. Deploy once to obtain the site's domain. `/demo` can be used immediately.
5. Add the Airtable runtime variables from the table below to **Production** using server-side environment settings.
6. Configure Google login using that domain, then redeploy. If using a custom domain, use the same exact origin throughout authentication setup.

The student machine's ignored `.vercel` directories link to student projects. NMU's new Vercel project creates its own project link.

### 5. Configure Google sign-in

1. Create/select an NMU-owned Google Cloud project. Configure Google Auth Platform branding, audience and consent. Add permitted test users while the OAuth app is in Testing.
2. Create an OAuth client of type **Web application**.
3. Register `https://YOUR-DOMAIN/api/auth/callback/google` as an authorized redirect URI. Local testing with the default script uses `http://127.0.0.1:3000/api/auth/callback/google`.
4. Set the four authentication variables below in Vercel Production. Generate a fresh `AUTH_SECRET` with `openssl rand -base64 32`. Store the generated value in secret settings.
5. Redeploy. Open `/`, sign in with an initial administrator email, and verify the shared workspace loads. Sign out and verify access ends.
6. Use **User Permissions** to register other real login emails and choose Admin, Staff or External Partner access. Grant External Partners project access and assign their tasks. Those users sign in with their own Google accounts. The role switcher is disabled in the shared workspace.

A verified Google account without an active matching Users record is denied access to shared data. Initial administrator emails are read only by the setup script, and should be NMU-owned receiving accounts for the final deployment.

## Environment variables

All secrets stay server-side. Never use `NEXT_PUBLIC_` for credentials or commit populated `.env.local` files.

| Name | Purpose | Required for |
| --- | --- | --- |
| `AUTH_SECRET` | Fresh Auth.js session secret | Google login |
| `AUTH_GOOGLE_ID` | NMU Google OAuth client ID | Google login |
| `AUTH_GOOGLE_SECRET` | NMU Google OAuth client secret | Google login |
| `AUTH_URL` | Exact deployed origin, including scheme | Google login setup |
| `AIRTABLE_TOKEN` | Receiving-base record read/write token | Shared workspace and files |
| `AIRTABLE_BASE_ID` | Receiving base ID | Shared workspace and files |
| `AIRTABLE_ADMIN_EMAILS` | Comma-separated initial administrator emails | Local setup command only |
| `AIRTABLE_TASKS_TABLE_ID` | Work table ID printed by setup | Shared files |
| `AIRTABLE_ATTACHMENTS_TABLE_ID` | Workspace Files table ID printed by setup | Shared files |
| `AIRTABLE_ATTACHMENT_FILE_FIELD_ID` | File field ID printed by setup | Shared files |
| `AIRTABLE_ATTACHMENTS_TOKEN` | Optional separate file token, otherwise AIRTABLE_TOKEN is used | Optional override |
| `AIRTABLE_TEAM_EMAILS` | Optional comma-separated allowlist for the Region-name banner | Optional Region display |
| `ATTACHMENT_TEAM_EMAILS` | Allowlist for legacy attachment-only mode when the shared workspace is unconfigured | Legacy optional integration |

## Airtable mapping and save behavior

| Application data | Airtable location |
| --- | --- |
| Users and permissions | Users, linked Roles, Workspace Access and integration metadata |
| Projects/programs and archive state | Session, linked Site and Region, integration metadata |
| Reusable templates | Template List and linked Steps |
| Tasks, owners, notes and dates | Work, linked Session/Steps/Workspace Owner, Workspace Status, Workspace Due and Notes |
| Links, instructions and additional task attributes | Work integration metadata, with Steps descriptions for template instructions |
| History, activity, personal reminders and custom role settings | Workspace Records |
| Uploaded task files | Workspace Files, linked to Work |

`Workspace ID` preserves application identifiers. `Workspace Data` stores application attributes that the original course schema does not represent. Existing formula and lookup fields remain intact. Writable Workspace fields provide status, deadline, owner and name overrides. The original Status and Due Date formulas may therefore differ from their Workspace overrides. Use the application or the Workspace columns when checking saved changes.

### Check saved task changes in Airtable

Open **Work** and use its **Grid view**. The visible columns after the primary formula are ordered as Workspace Name, Workspace Status, Workspace Due, Workspace Owner, Notes, Session, Workspace Files and Workspace Deleted. Legacy formula/lookup columns and internal identifier/JSON columns are hidden in this view and remain available under **Hide fields**.

To verify a task status, locate the task using Workspace Name and read Workspace Status. The WIP separator table is not the task store. Workspace Records contains history, activity and reminders with internal record identifiers. On December 10, the team verified that TEST Angela task appeared in Work with Workspace Status set to In progress.

Records deleted through the application are marked `Workspace Deleted` and omitted from the application. They remain recoverable in Airtable. To inspect active data in Airtable, filter that checkbox to unchecked. Templates and project/task changes are read again on refresh, browser focus and approximately every 30 seconds while the workspace is open. Calendar and Dashboard derive from the same task data.

The interface waits for each save before accepting more edits, reports Airtable errors, and restores its last confirmed state after a failed save. Stale views are rejected with a reload instruction. Writes are serialized within a server process. Airtable provides no atomic transaction across all the related records, so saves on multiple server instances can still race. Avoid simultaneous structural edits during the course handoff. Failed multi-record saves attempt to restore prior fields; an explicit recovery error requires administrator inspection before retrying.

Shared attachments support PDF, Word, Excel and common images. The application limit is 4 MiB; hosting request limits can lower the practical limit. File operations require authenticated membership, and changes require an active task assigned to the user or Admin access. Archive records are read-only through the task editor.

## Verification and remaining handoff work

December 10 validation passed 47 unit tests, production compilation, three authentication integration checks and direct read/write checks against the handoff base. Template prerequisite creation and removal were also verified against native Airtable links. Temporary tests verified template/program/task creation, ownership, deadlines, status, notes, links, archives, reminders, authenticated HTTP saves and attachment upload/download/removal. Unknown membership, cross-origin writes and unauthorized staff edits were rejected.

Tim and Angela completed a live browser acceptance check on December 10 using their own Google accounts. Tim could see the program and tasks Angela created, and both users confirmed that edits saved by either account became visible to the other. This verifies the current deployment’s real Google login and shared Admin read/write workflow.

Before final submission, complete and record these receiving-owner checks:

- Confirm source-repository access and all submitted links.
- Follow deployment instructions with the receiving accounts and test actual Google consent/callback on the final domain.
- Admin cross-account editing has passed live browser acceptance. Check Staff and External Partner behavior with real Google accounts if those roles will be used. Their authenticated API permission and save flows passed the integration checks.
- Team-created disposable test records have been removed. Course-provided reference examples are intentionally retained as described above. This documented choice leaves sample data in the submitted base, whereas the assignment asks for a base with no test data. The supplied YMCA template has no linked steps and needs sponsor confirmation before use.
- Before the repository was made public, a pattern scan covered 60 locally available commits and 246 unique objects and found no matching common credential formats or tracked real environment files. Repeat secret checks when adding credentials or integrations. Pattern scanning cannot prove the absence of every possible sensitive value.
- Review production security and concurrency limitations before introducing sensitive operational data. There is no malware scanning, external calendar sync, scheduled reminder delivery or organization-wide Google sign-in restriction. Workspace membership provides the data-access restriction.

Store credentials in NMU's hosting secret settings and approved password manager. Restrict access to designated maintainers. Hosting, Airtable API calls and file storage consume the receiving account's quotas; review the selected plans and expected usage. No OpenAI API key is required to run the application.

## AI-assisted development

The team used ChatGPT for planning, explanations and presentation preparation, and Codex for implementation, review, integration, testing and deployment assistance. Team members reviewed changes and sponsor feedback guided revisions.

Instructions given to coding agents included keeping secrets out of Git and responses, keeping Airtable tokens server-side, preserving existing workflows when integrating teammate changes, checking changes before deployment, using sample records for tests and obtaining authorization for external changes. The initial handoff audit was read-only. The subsequent shared-workspace implementation and Base changes were authorized by the team.

Earlier development notes remain in `prototype/README.md`, `prototype/GOOGLE-SIGN-IN.md`, `prototype/FEEDBACK-REVISION.md` and `prototype/MEMBER-2-DATA.md`. They contain historical student branch/deployment references. Use this root README for receiving-owner setup.
