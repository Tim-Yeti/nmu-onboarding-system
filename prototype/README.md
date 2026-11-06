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

All programs, identities, tasks, offsets and instructions are fictional examples. The NonYMCA profile label follows Angela's version and still needs sponsor validation. There is no Airtable connection, real authentication, email sending, push delivery or cross-device synchronization. Demo user selection only simulates permissions; all mock data is delivered to the browser.

Day 1 defaults to the browser's local today. The 112-day minimum was removed because the sponsor feedback did not confirm such a rule. Task deadlines may fall before Day 1 or after it. Past deadlines produce a review warning, not a creation block.

Reminders are personal browser-local checklists, separate from task-derived overdue and upcoming summaries. They are not automatic scheduled notifications. Dashboard's program filter affects task summaries and program cards, not a user's personal reminder list.

Collaborators see their own assigned work, including personal progress within relevant programs. Administrators see full program progress and can assign work. Final permissions remain subject to sponsor review.

Data uses localStorage key nmu-feedback-v2 to keep this revision's trial data separate from the previous demo. Reset demo data restores samples and clears this browser's reminders and edits.

## Deploy

Use the existing Tim-Yeti/nmu-onboarding-system repository on the independent feedback-dashboard-v2 branch. Vercel Root Directory: prototype. Framework: Next.js. Build Command: npm run build. No environment variables or production credentials are required.

Keep Airtable secrets server-side when implementing the future integration. Validate real fields, linked records, template offsets, permissions and date-change policies first.
