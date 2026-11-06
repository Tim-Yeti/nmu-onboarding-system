# NMU sponsor feedback demo

Updated from Angela Qiu's angela/local-airtable-demo branch (c3d5a68). Built with Next.js, TypeScript and Tailwind CSS. See FEEDBACK-REVISION.md for the change list and image sources.

## Run

Use Node.js 22.18+ or 24:

```sh
npm ci
npm test
npm run build
npm start
```

For development use npm run dev.

## What to try

1. Start as Alex: view the compact Dashboard, deadline reminders and dedicated Unassigned Tasks block.
2. Open an unassigned task, select an active owner, and save.
3. Switch to that collaborator. Dashboard now summarizes their own work. My Programs and My Tasks show their relevant records, with program filters.
4. Open a task, read What to do, edit notes, and change status. Refresh to verify persistence.
5. Add a personal reminder on Dashboard, then refresh. Other demo users do not see that reminder.
6. Switch to Alex, create a program with Day 1 defaulted to today. Preview tasks, review past-date warnings, change titles, owners or deadlines, and confirm.
7. Open a program and review progress. Card photos are consistent by program type.

## Scope and assumptions

All programs, identities, tasks, offsets and instructions are fictional examples. The NonYMCA profile label follows Angela's version and still needs sponsor validation. The demo has no Airtable connection, email sending, push delivery or cross-device synchronization. This branch adds Google account authentication at `/`; see the setup section below. Demo user selection only simulates permissions; all mock data is delivered to the browser.

Day 1 defaults to the browser's local today. The 112-day minimum was removed because the sponsor feedback did not confirm such a rule. Task deadlines may fall before Day 1 or after it. Past deadlines produce a review warning, not a creation block.

Reminders are personal browser-local checklists, separate from task-derived overdue and upcoming summaries. They are not automatic scheduled notifications. Dashboard's program filter affects task summaries and program cards, not a user's personal reminder list.

Collaborators see their own assigned work, including personal progress within relevant programs. Administrators see full program progress and can assign work. Final permissions remain subject to sponsor review.

Data uses localStorage key nmu-feedback-v2 to keep this revision's trial data separate from the previous demo. Reset demo data restores samples and clears this browser's reminders and edits.

## Deploy

Use the existing Tim-Yeti/nmu-onboarding-system Vercel project, with Production Branch set to main. Vercel Root Directory: prototype. Framework: Next.js. Build Command: npm run build. The `/demo` route requires no environment variables. Google sign-in requires the server environment variables in `.env.example`; see GOOGLE-SIGN-IN.md.

Keep Airtable secrets server-side when implementing the future integration. Validate real fields, linked records, template offsets, permissions and date-change policies first.


## Personal feedback branch

`liy412/task-management-google-auth` is based on `feedback-dashboard-v2` at `96c0840`.

- Create-program review supports adding custom tasks and removing template tasks, without changing the reusable template. At least one task is required.
- After creation, administrators can open a program and choose **Add task**, including title, instructions, owner, deadline and phase. Open a task to **Delete task** with confirmation. Removing a task also removes prerequisite references to it and updates progress/counts. Collaborators keep their existing update-only permissions.
- `/` provides Google account sign-in/out. `/demo` retains the sponsor demo. Follow `GOOGLE-SIGN-IN.md` for the required Google Cloud and deployment setup. Login is not active until those environment variables are supplied.
- The active-program dashboard link preserves the selected program. Collaborator task filters include Needs attention.

Validation: `npm test`, `npm run build`, then `npm run test:auth`. OAuth end-to-end requires configured credentials and a test Google account.
