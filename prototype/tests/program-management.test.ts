import { test } from "node:test";
import assert from "node:assert/strict";
import { initialStore, profiles } from "../lib/model.ts";
import {
  changeLocationFilter,
  deleteProgram,
  deleteTemplate,
  locationOptions,
  matchesLocation,
} from "../lib/program-management.ts";

test("template deletion is persisted as an empty catalog and preserves program snapshots", () => {
  const before = initialStore();
  const updated = profiles.reduce(
    (store, template) => deleteTemplate(store, template.id, profiles),
    { ...before, templates: undefined } as typeof before,
  );
  assert.deepEqual(updated.templates, []);
  assert.deepEqual(JSON.parse(JSON.stringify(updated)).templates, []);
  assert.equal(updated.programs, before.programs);
  assert.equal(updated.tasks, before.tasks);
});

test("program deletion removes only its tasks and activity and cleans dangling dependencies", () => {
  const before = initialStore();
  const [deleted, kept] = before.programs;
  const removedTask = before.tasks.find(
    (task) => task.programId === deleted.id,
  )!;
  const keptTask = before.tasks.find((task) => task.programId === kept.id)!;
  const store = {
    ...before,
    tasks: before.tasks.map((task) =>
      task.id === keptTask.id
        ? {
            ...task,
            instructor: { name: "Test instructor" },
            resourceUrls: ["https://example.com/"],
            dependencies: [...task.dependencies, removedTask.id],
          }
        : task,
    ),
    activity: [
      ...before.activity,
      {
        id: "kept",
        programId: kept.id,
        text: "Kept",
        at: "2026-11-11T00:00:00.000Z",
      },
    ],
  };
  const after = deleteProgram(store, deleted.id);
  assert.equal(after.programs.includes(kept), true);
  assert.equal(
    after.programs.some((program) => program.id === deleted.id),
    false,
  );
  assert.equal(
    after.tasks.some((task) => task.programId === deleted.id),
    false,
  );
  assert.equal(
    after.activity.some((item) => item.programId === deleted.id),
    false,
  );
  assert.equal(
    after.activity.some((item) => item.id === "kept"),
    true,
  );
  assert.deepEqual(
    after.tasks.find((task) => task.id === keptTask.id),
    {
      ...keptTask,
      instructor: { name: "Test instructor" },
      resourceUrls: ["https://example.com/"],
    },
  );
  assert.equal(after.templates, store.templates);
});

test("dependent filters use saved locations, handle missing fields and clear child selections", () => {
  const seed = initialStore().programs[0];
  const programs = [
    { ...seed, region: "Northwest", state: "WA", city: "Seattle" },
    { ...seed, region: " northwest ", state: "wa", city: "Tacoma" },
    { ...seed, region: "Northwest", state: "OR", city: "Portland" },
    { ...seed, region: undefined, state: "", city: "" },
  ];
  assert.equal(programs.filter((item) => matchesLocation(item, {})).length, 4);
  assert.equal(
    programs.filter((item) => matchesLocation(item, { region: "" })).length,
    1,
  );
  assert.deepEqual(
    locationOptions(programs, { region: "northwest", state: "wa" }, "city").map(
      ([value]) => value,
    ),
    ["seattle", "tacoma"],
  );
  assert.deepEqual(
    locationOptions(programs, { region: "northwest" }, "state").map(
      ([value]) => value,
    ),
    ["or", "wa"],
  );
  assert.equal(
    programs.filter((item) =>
      matchesLocation(item, {
        region: "northwest",
        state: "wa",
        city: "seattle",
      }),
    ).length,
    1,
  );
  assert.deepEqual(
    changeLocationFilter(
      { region: "northwest", state: "wa", city: "seattle" },
      "state",
      "or",
    ),
    { region: "northwest", state: "or" },
  );
  assert.deepEqual(
    changeLocationFilter({ region: "northwest", state: "wa" }, "region"),
    { region: undefined },
  );
});
