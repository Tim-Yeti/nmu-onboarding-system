# NMU onboarding interactive prototype

Week 6 sponsor feedback demo built with Next.js, TypeScript and Tailwind CSS. All names, programs and template rules in the application are fictional examples. No Airtable access, authentication or email sending is implemented.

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

Demo uses a single owner per task, three statuses, and simplified program/session records. Profiles are not sponsor-validated. Formal program completion, multiple owners, detailed permissions, manual deadline overrides on rescheduling, timezone policies, real resource links, calendar, template administration, reminders and Airtable field/formula mappings remain future MVP work. No calendar or email integration is implied by this prototype.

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
