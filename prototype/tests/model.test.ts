import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createCustomTask,
  removeTask,
  addDays,
  generateTasks,
  initialStore,
  profiles,
  progress,
  users,
  validProgramStart,
  programColor,
  type Program,
} from "../lib/model.ts";
test("Day 1 offsets cross year, month and leap-day boundaries", () => {
  assert.equal(addDays("2027-01-02", -7), "2026-12-26");
  assert.equal(addDays("2028-02-28", 2), "2028-03-01");
  assert.equal(addDays("2026-12-30", 7), "2027-01-06");
});
test("generation assigns a unique active role match, leaves ambiguous and inactive matches unassigned", () => {
  const p: Program = {
    id: "test",
    name: "Test",
    city: "Seattle",
    state: "WA",
    start: "2026-12-01",
    type: "Swim Safely Series",
    profileId: "college",
    siteId: "site",
  };
  const tasks = generateTasks(p, profiles[0]);
  assert.equal(tasks.find((t) => t.stepId === "scope")?.owner, "alex");
  assert.equal(tasks.find((t) => t.stepId === "registration")?.owner, "");
  assert.equal(tasks.find((t) => t.stepId === "report")?.owner, "");
  assert.equal(tasks.find((t) => t.stepId === "scope")?.due, "2026-10-20");
  assert.equal(tasks.find((t) => t.stepId === "report")?.due, "2026-12-22");
  assert.deepEqual(tasks.find((t) => t.stepId === "report")?.dependencies, [
    "test-feedback",
  ]);
});
test("external role placeholders remain unassigned even when their name matches an NMU role", () => {
  const program = initialStore().programs[0];
  const template = {
    ...profiles[0],
    steps: [{ ...profiles[0].steps[0], role: "Program Manager", roleType: "External" as const }],
  };
  const [task] = generateTasks(program, template);
  assert.equal(task.roleType, "External");
  assert.equal(task.owner, "");
});
test("seed data has valid relationships and rollups respond to task updates", () => {
  const s = initialStore();
  assert.equal(s.programs.length, 4);
  assert.equal(s.tasks.length, 40);
  for (const t of s.tasks) {
    assert.ok(s.programs.some((p) => p.id === t.programId));
    assert.ok(!t.owner || users.some((u) => u.id === t.owner && u.active));
    for (const d of t.dependencies)
      assert.ok(
        s.tasks.some(
          (other) => other.id === d && other.programId === t.programId,
        ),
      );
  }
  const list = s.tasks.filter((t) => t.programId === "p1");
  assert.equal(progress(list), 30);
  const pending = list.find((t) => t.status !== "Done")!;
  assert.equal(
    progress(
      list.map((t) => (t.id === pending.id ? { ...t, status: "Done" } : t)),
    ),
    40,
  );
});

test("Day 1 accepts today and dates within 112 days; rejects invalid dates", () => {
  assert.equal(validProgramStart("2026-11-06"), true);
  assert.equal(validProgramStart("2026-12-01"), true);
  assert.equal(validProgramStart("2026-02-30"), false);
  assert.equal(validProgramStart(""), false);
});
test("generated tasks include detailed instructions and programs have distinct, overrideable colors", () => {
  const s = initialStore();
  assert.ok(s.tasks.every((t) => t.description && t.description.length > 40));
  assert.notEqual(programColor(s.programs[0]), programColor(s.programs[2]));
  assert.equal(programColor(s.programs[0]), programColor({ ...s.programs[0] }));
  assert.equal(programColor({ ...s.programs[0], color: "#dceee5" }), "#dceee5");
});

test("custom tasks validate input and preserve program ownership", () => {
  const t = createCustomTask(
    "p1",
    {
      name: "  Follow up  ",
      due: "2026-11-07",
      owner: "alex",
      description: "Call partner",
    },
    "custom-1",
  );
  assert.equal(t.name, "Follow up");
  assert.equal(t.programId, "p1");
  assert.equal(t.owner, "alex");
  assert.equal(t.status, "Not started");
  assert.deepEqual(t.dependencies, []);
  assert.throws(() =>
    createCustomTask("p1", { name: " ", due: "2026-11-07" }, "bad"),
  );
  assert.throws(() =>
    createCustomTask("p1", { name: "Task", due: "2026-02-30" }, "bad"),
  );
  assert.throws(() =>
    createCustomTask(
      "p1",
      { name: "Task", due: "2026-11-07", owner: "casey" },
      "bad",
    ),
  );
});
test("deleting a task clears prerequisites and updates progress without mutating templates", () => {
  const s = initialStore(),
    target = s.tasks.find((t) => t.stepId === "scope" && t.programId === "p1")!;
  const result = removeTask(s.tasks, target.id);
  assert.equal(result.length, s.tasks.length - 1);
  assert.ok(result.every((t) => !t.dependencies.includes(target.id)));
  assert.ok(s.tasks.some((t) => t.dependencies.includes(target.id)));
  assert.equal(profiles[0].steps.length, 10);
  assert.equal(progress(result.filter((t) => t.programId === "p1")), 22);
  const custom = createCustomTask(
    "p1",
    { name: "New work", due: "2026-11-07" },
    "new",
  );
  assert.equal(
    progress([...s.tasks.filter((t) => t.programId === "p1"), custom]),
    27,
  );
  assert.deepEqual(removeTask([custom], custom.id), []);
});
