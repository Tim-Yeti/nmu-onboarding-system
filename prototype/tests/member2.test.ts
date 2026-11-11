import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateTasks,
  initialStore,
  progress,
  removeTask,
  type Profile,
} from "../lib/model.ts";
import {
  duplicateTemplate,
  removeTemplateStep,
  resourceUrls,
  saveTemplate,
  updateCompletion,
} from "../lib/member2.ts";
import { browserWorkspaceData } from "../lib/workspace-data.ts";

test("templates persist, duplicate independently and affect only future programs", () => {
  const seed = initialStore();
  const template: Profile = {
    id: "my-template",
    name: "Instructor onboarding",
    type: seed.programs[0].type,
    steps: [
      {
        id: "first",
        name: "Set up",
        role: "Program Manager",
        offset: 0,
        phase: "Before program",
      },
      {
        id: "second",
        name: "Review",
        description: "Review the plan",
        role: "",
        offset: 1,
        phase: "Before program",
        prerequisite: "first",
      },
    ],
  };
  const program = {
    ...seed.programs[0],
    id: "new-program",
    profileId: template.id,
  };
  const original = generateTasks(program, template);
  assert.equal(new Set(original.map((task) => task.id)).size, 2);
  assert.deepEqual(original[1].dependencies, ["new-program-first"]);
  const stored = saveTemplate(
    {
      ...seed,
      programs: [...seed.programs, program],
      tasks: [...seed.tasks, ...original],
    },
    template,
  );
  const copy = duplicateTemplate(stored.templates!.at(-1)!, "copy");
  copy.steps[0].name = "Copied task";
  assert.equal(stored.templates!.at(-1)!.steps[0].name, "Set up");
  const edited = {
    ...template,
    steps: removeTemplateStep(template.steps, "first").map((step) => ({
      ...step,
      name: "Updated review",
    })),
  };
  const saved = saveTemplate(saveTemplate(stored, copy), edited);
  assert.equal(
    saved.templates!.filter((item) => item.id === template.id).length,
    1,
  );
  assert.deepEqual(saved.tasks.slice(-2), original);
  const future = generateTasks(
    { ...program, id: "future" },
    saved.templates!.find((item) => item.id === template.id)!,
  );
  assert.deepEqual(
    future.map((task) => [task.id, task.name, task.dependencies]),
    [["future-second", "Updated review", []]],
  );

  const memory = new Map<string, string>();
  const data = browserWorkspaceData(
    {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => {
        memory.set(key, value);
      },
    },
    "test",
  );
  data.save({ ...saved, templates: undefined });
  assert.equal(data.load().templates!.length, seed.templates!.length);
  const withFields = {
    ...saved,
    tasks: saved.tasks.map((task) =>
      task.id === original[0].id
        ? {
            ...task,
            instructor: { name: "Test Instructor" },
            resourceUrls: resourceUrls("https://example.com/handbook"),
          }
        : task,
    ),
  };
  data.save(withFields);
  const reopened = data.load();
  assert.deepEqual(
    reopened.templates,
    JSON.parse(JSON.stringify(saved.templates)),
  );
  assert.deepEqual(
    reopened.tasks.find((task) => task.id === original[0].id)?.instructor,
    { name: "Test Instructor" },
  );
  assert.deepEqual(
    reopened.tasks.find((task) => task.id === original[0].id)?.resourceUrls,
    ["https://example.com/handbook"],
  );
});

test("completion timestamps survive edits and reset on reopening", () => {
  const task = initialStore().tasks.find((item) => item.status !== "Done")!;
  const at = "2026-11-11T01:00:00.000Z";
  const later = "2026-11-11T02:00:00.000Z";
  const done = updateCompletion(task, "Done", "alex", at);
  assert.equal(done.completedAt, at);
  assert.equal(progress([done]), 100);
  assert.equal(
    updateCompletion({ ...done, notes: "Edited" }, "Done", "jamie", later)
      .completedAt,
    at,
  );
  const reopened = updateCompletion(done, "In progress", "alex", later);
  assert.equal(reopened.completedAt, undefined);
  assert.equal(reopened.completedBy, undefined);
  assert.equal(progress([reopened]), 0);
  assert.equal(
    updateCompletion(reopened, "Done", "jamie", later).completedAt,
    later,
  );
  assert.deepEqual(
    removeTask(
      [done, { ...task, id: "dependent", dependencies: [done.id] }],
      done.id,
    ).map((item) => [item.id, item.dependencies]),
    [["dependent", []]],
  );
});

test("resource links validate, deduplicate and allow removal", () => {
  assert.deepEqual(
    resourceUrls(
      " https://example.com/a\n\nhttps://example.com/a\nhttp://example.org/ ",
    ),
    ["https://example.com/a", "http://example.org/"],
  );
  assert.deepEqual(resourceUrls(" \n "), []);
  for (const value of [
    "example.com",
    "javascript:alert(1)",
    "https://user:password@example.com",
    "file:///tmp/test",
  ])
    assert.throws(() => resourceUrls(value));
});
