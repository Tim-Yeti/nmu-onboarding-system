import { test } from "node:test";
import assert from "node:assert/strict";
import { initialStore, users, type Store } from "../lib/model.ts";
import {
  actorFor,
  authorizeChange,
  decode,
  validateStore,
  visibleStore,
} from "../lib/airtable-workspace.ts";

function fixture(): Store {
  const store = initialStore();
  store.users = structuredClone(users);
  return store;
}
test("live membership uses verified email and rejects unknown or inactive accounts", () => {
  const store = fixture();
  const user = store.users![0];
  assert.equal(actorFor(store, user.email.toUpperCase()).id, user.id);
  assert.throws(() => actorFor(store, "unknown@example.invalid"));
  user.active = false;
  assert.throws(() => actorFor(store, user.email));
});
test("external partner responses omit other tasks, templates and member emails", () => {
  const store = fixture();
  const user = store.users!.find((user) => user.access === "External Partner")!;
  const view = visibleStore(store, user);
  assert.ok(view.tasks.every((task) => task.owner === user.id));
  assert.deepEqual(view.templates, []);
  assert.ok(
    view
      .users!.filter((member) => member.id !== user.id)
      .every((member) => member.email === ""),
  );
});
test("staff saves reject escalation, project changes and edits to another owner", () => {
  const store = fixture();
  const user = store.users!.find((user) => user.access === "Staff")!;
  const view = visibleStore(store, user);
  const forged = structuredClone(view);
  forged.users!.find((member) => member.id === user.id)!.access = "Admin";
  assert.throws(() => authorizeChange(store, view, forged, user));
  assert.throws(() =>
    authorizeChange(store, view, { ...view, programs: [] }, user),
  );
  const altered = structuredClone(view);
  altered.tasks.find((task) => task.owner !== user.id)!.notes = "Not allowed";
  assert.throws(() => authorizeChange(store, view, altered, user));
});
test("staff completion generates server actor/history and does not trust completion evidence", () => {
  const store = fixture();
  const user = store.users!.find((user) => user.access === "Staff")!;
  const task = store.tasks.find(
    (task) =>
      !store.programs.find((program) => program.id === task.programId)
        ?.archivedAt,
  )!;
  task.owner = user.id;
  task.status = "Not started";
  const view = visibleStore(store, user);
  const proposed = structuredClone(view);
  const updated = proposed.tasks.find((item) => item.id === task.id)!;
  updated.status = "Done";
  updated.completedBy = "spoofed";
  updated.completedAt = "1900-01-01";
  const result = authorizeChange(store, view, proposed, user);
  assert.equal(
    result.tasks.find((item) => item.id === task.id)!.completedBy,
    user.id,
  );
  assert.equal(result.history!.at(-1)!.actorId, user.id);
  assert.notEqual(
    result.tasks.find((item) => item.id === task.id)!.completedAt,
    "1900-01-01",
  );
});
test("stale writes, duplicate IDs and cross-user reminder replacement are rejected", () => {
  const store = fixture();
  const admin = store.users!.find((user) => user.access === "Admin")!;
  const before = structuredClone(store);
  store.tasks[0].notes = "Another editor saved";
  assert.throws(() => authorizeChange(store, before, before, admin), /Reload/);
  const invalid = structuredClone(store);
  invalid.tasks.push(invalid.tasks[0]);
  assert.throws(() => validateStore(invalid));
  const staff = store.users!.find((user) => user.access === "Staff")!;
  store.reminders = [
    {
      id: "private-reminder",
      owner: admin.id,
      title: "Private",
      due: "2026-12-20",
      done: false,
    },
  ];
  const view = visibleStore(store, staff);
  assert.throws(() =>
    authorizeChange(
      store,
      view,
      { ...view, reminders: [{ ...store.reminders![0], owner: staff.id }] },
      staff,
    ),
  );
});
test("Airtable decoder preserves empty template collections and excludes deleted rows", () => {
  const store = decode({
    Users: [],
    Session: [{ id: "deleted", fields: { "Workspace Deleted": true } }],
    Work: [],
    "Template List": [],
    Steps: [],
  });
  assert.deepEqual(store.programs, []);
  assert.deepEqual(store.templates, []);
});

test('deleting a template preserves instructions on existing tasks linked to its steps', () => {
  const store = decode({
    Users: [], Site: [], Region: [], Roles: [], 'Workspace Records': [],
    Session: [{id:'project',fields:{'Start Date':'2026-12-20','Workspace Name':'Project'}}],
    Work: [{id:'task',fields:{Session:['project'],Steps:['step'],Notes:''}}],
    'Template List': [{id:'template',fields:{'List Name (Unique)':'Deleted','Workspace Deleted':true}}],
    Steps: [{id:'step',fields:{'Short Description':'Keep this instruction','Long Description':'Existing task detail',Template:['template'],'Workspace Deleted':true}}],
  });
  assert.equal(store.templates!.length,0);
  assert.equal(store.tasks[0].name,'Keep this instruction');
  assert.equal(store.tasks[0].description,'Existing task detail');
});
