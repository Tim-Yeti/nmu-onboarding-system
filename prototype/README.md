# NMU sponsor feedback demo

Built from the latest shared `main` workspace, including Google sign-in and task management, with Angela's calendar and project-history work integrated on `angela/local-airtable-demo`. Built with Next.js, TypeScript and Tailwind CSS. See FEEDBACK-REVISION.md for the earlier change list and image sources.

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

## November 11: Angela — Calendar, Sorting & Archive History

- My Tasks: List / Calendar uses one filtered task collection, always restricted to the selected demo user's assignments. Calendar displays deadlines and a separate undated section. Previous/next month and Today never change filters. Calendar entries use a stable color for each project, while preserving any project color selected by the user.
- Cross-project task views: AND-combined search, task status, geographic State, dependent City, Program ID and inclusive deadline range. Either endpoint is optional; date ranges exclude undated tasks. Invalid ranges show an error. The compact filter panel stays collapsed until needed and shows removable active-filter chips, Clear filters, matching counts, empty states and State/City sorting.
- Archive project retains the full project and tasks. Archive History opens those records; archiving does not complete tasks. Project details include Tasks / History tabs.
- History records successful actual changes to status, owner, deadline and notes, plus archive actions, with actor/time/before/after. Cancel and no-op edits generate no events. Persistence failure leaves the prior React state intact and reports an error.
- Archive History reports outcomes at archive time rather than presenting the result as current progress. Completion rate is Done / all project tasks. Verified on-time rate is known on-time / Done tasks with usable completion timing and deadline records. Completion-record coverage is known timing / all Done tasks. Missing completion timestamps or deadlines are shown as unavailable and count as neither on-time nor late. New completion transitions capture actor, timestamp, local completion date and deadline snapshot; existing Done tasks are not backfilled from their current owners.

### Integration with Yang and future Airtable work

The existing shared `TaskDialog` remains the task editor for lists and calendars. Its `onSave` passes status, notes, owner and deadline to `updateTask` in `app/workspace.tsx`; administrator-only owner/deadline controls are the minimal editor addition. Keep this common save boundary when extending Yang's editor. `lib/history.ts` centralizes change detection, history reading, metrics and persistence; do not separately write events in calendar components. A future server adapter should commit task changes and history atomically before updating UI state.

`lib/workspace.ts` centralizes date-only handling, filtering and calendar entry conversion. `components/MonthCalendar.tsx` renders the My Tasks month view and keeps no task copy. IDs link records. Geographic fields live on projects. No Airtable requests, external calendar sync, deployment or backend were added. Justin owns the later Airtable persistence integration.

### Validation for this revision

- `npm test`: 15 passing tests covering authentication configuration, existing task rules, combined and independent filters, inclusive/open date ranges, undated tasks, invalid ranges, ownership scope, same-name project IDs, State/City sorting, month boundaries, change records, persistence failures, archives and unknown completion timing.
- `npm run build`: production compilation and TypeScript passed.
- Browser: compact State/City filtering and active chips; calendar project colors; navigation and Today preserve filters; a calendar task opens the shared dialog; status save creates a before/after event; archive retains 10 tasks and reports 30% completion plus verified on-time and record coverage; archived task details are read-only and Archive History remains accessible.
- Browser verification used isolated localhost port 3011 and fictional data. Seattle Swim Safely is archived in that browser's demo storage as a verification example.
