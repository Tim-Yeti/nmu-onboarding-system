# NMU onboarding interactive prototype

Week 6 sponsor feedback demo built with Next.js, TypeScript and Tailwind CSS. Names, programs, task instructions and offsets are fictional examples. NonYMCA is mapped to Swim Safely Series per the team decision; its ten demo tasks are not the actual 141 Airtable steps. No Airtable access, authentication or email sending is implemented.

## Run locally

Use Node.js 22.18+ or 24, then:

```sh
npm ci
npm run dev
```

Open the Local URL printed by Next.js. `npm run build` produces a production build; `npm start` serves that build. `npm test` checks the model's date arithmetic, assignment rules, record relationships and progress calculations.

## Walkthrough

1. Inspect the administrator dashboard as Alex Morgan.
2. Choose Create program. Enter program details and select a program type and sample site profile.
3. Generate a plan. Review all ten tasks, adjust an owner and deadline, then confirm.
4. Find the created program under All Projects and open its tasks.
5. Use the demo user selector to switch to the employee assigned a task.
6. Open that task, change its status and notes, and save.
7. Switch back to Alex and inspect the updated task count, program progress and activity.
8. Refresh to check browser persistence. Use Reset demo data to restore the original sample workspace.

Previewing a plan does not create records until confirmation. Dependencies are informational. Role matches with more than one active user or no active user remain unassigned until reviewed. The inactive Development Director demonstrates an unmatched role.

## Storage and permissions

Data lives in browser localStorage under `nmu-prototype-v1`. Every browser/device has its own copy; the deployed URL shares the application, not live collaborative records. Private browsing or clearing browser storage can remove changes. The selector only simulates user perspectives. All fictional records are delivered to the browser; it is not secure authorization.

## Assumptions and scope

Task deadlines use illustrative calendar-day offsets from Day 1. Program Type and Site Profile are distinct. A program represents one session at a site; `siteId` preserves a site reference for later mapping. Tasks include before, during and after program work. Progress is completed tasks divided by all tasks; passing Day 1 does not mark a project complete. Overdue and unassigned are derived conditions, not task statuses. Initial dates are relative to the first visit, then persist until reset.

Demo uses a single owner per task, three statuses (Not started / In progress / Done), and simplified program/session records. Profiles are not sponsor-validated. Formal program completion, multiple owners, detailed permissions, manual deadline overrides on rescheduling, timezone policies, real resource links, calendar, template administration, reminders and Airtable field/formula mappings remain future MVP work. No calendar or email integration is implied by this prototype.

## Structure

- `app/page.tsx`: four workspace views, creation preview and task editing.
- `app/globals.css`: responsive application styling with Tailwind available.
- `lib/model.ts`: shared types, fictional records, generation and derived metrics.
- `tests/model.test.ts`: business logic checks.

Future Airtable calls should run through a server-side service layer with real authorization. Preserve Site → Session → Work and Template List → Steps → Work relationships when validating the actual schema. Production secrets must never enter client components or repository history.

## Existing GitHub repository and Vercel

No repository or deployment has been created by this prototype.

1. Clone the existing `Tim-Yeti/nmu-onboarding-system` repository to a separate folder and inspect its contents first.
2. Create a feature branch, then copy this source into the appropriate app directory without overwriting existing work. Exclude `node_modules`, `.next` and local secrets. Keep `package-lock.json`.
3. Run `npm ci`, `npm test`, and `npm run build`; review the diff, commit and push the branch, then open a pull request against the existing repository.
4. After deployment approval, import that existing repository into Vercel. Use the Next.js framework preset. Select the directory containing this `package.json` as Root Directory if the app sits in a subdirectory. No environment variables are needed for this mock demo.
5. Deploy the approved branch and test the resulting browser URL using the walkthrough. Verify project access settings allow the intended teammates/sponsor to open it.

Review current platform settings during deployment. The course guides, RFP and sponsor materials are intentionally not included in this shareable source.

## November 5 local demo revision

- Administrator dashboard removes the large marketing banner. Clickable statistics are ordered: Needs attention, Due this week, Active programs, Tasks completed.
- Task collaborators see a compact NMU purpose card and can filter My Tasks by project as well as status.
- Task dialogs include illustrative detailed instructions and editable notes with a character count. Notes and statuses persist in this browser; existing Completed values migrate to Done.
- Unassigned tasks remain visible through the administrator task filters. Progress bars are retained.
- New programs require Day 1 at least 112 calendar days from the browser's local today. November 5, 2026 yields February 25, 2027. Existing sample programs intentionally illustrate ongoing work and are not rejected retroactively.
- Program colors default consistently by program type; administrators can select a palette color during creation or in program details.
- Preview titles, owners and dates can be edited before confirmation.
- Full Airtable integration and genuine authentication were explicitly deferred by the user for Friday's mock demo. No shared data, deployment or push is authorized.

### Friday walkthrough (up to 15 minutes)

1. Explain the mock-data/browser-only storage and simulated user selector (1 minute).
2. Show the simplified dashboard, clickable attention/due/completed cards and progress (3 minutes).
3. Create a Swim Safely Series / NonYMCA sample program with a start at least 112 days ahead. Review, edit a title/owner/deadline, leave one task unassigned and confirm (4 minutes).
4. Switch to the assigned collaborator. Filter My Tasks by project, read What to do, edit notes, set In progress then Done, and refresh to verify browser persistence (3 minutes).
5. Return to the administrator view and show updated progress. Ask Catalina about priorities, instructions, notes and preparation time (4 minutes).

### Validation

- `npm test`: five logic tests covering calendar boundaries, assignment matching, relationships/progress, the 112-day boundary, detailed instructions and color consistency.
- `npm run build`: production compile and TypeScript check.
- Browser checks: attention-card navigation; collaborator project filtering; detailed instructions; notes and In progress retained after refresh; creation default/minimum date; preview title and owner edits; unassigned tasks and selected color retained on confirmation.
- Use `npm run build` followed by `npm start` for the demo. The local development watcher hit a macOS open-file limit; the production server avoids that watcher.
- Browser-local test data may be present. Reset demo data is destructive to this browser's mock edits; use it only when ready to discard those edits.
