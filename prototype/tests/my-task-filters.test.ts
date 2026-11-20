import { test } from "node:test";
import assert from "node:assert/strict";
import { initialStore, programColor } from "../lib/model.ts";
import {
  changeLocationFilter,
  locationOptions,
} from "../lib/program-management.ts";
import { emptyFilters, filterTasks, taskEntries } from "../lib/task-filters.ts";

test("My Tasks combines dependent locations, search, program, status and inclusive deadlines", () => {
  const seed = initialStore();
  const programs = [
    {
      ...seed.programs[0],
      id: "a",
      region: "West",
      state: "WA",
      city: "Seattle",
    },
    {
      ...seed.programs[0],
      id: "b",
      region: "West",
      state: "OR",
      city: "Portland",
    },
    {
      ...seed.programs[0],
      id: "c",
      region: "East",
      state: "NY",
      city: "Albany",
    },
  ];
  const base = {
    ...seed.tasks[0],
    owner: "alex",
    name: "Review guide",
    due: "2026-11-13",
    status: "Done" as const,
  };
  const tasks = [
    { ...base, id: "1", programId: "a" },
    { ...base, id: "2", programId: "b" },
    { ...base, id: "3", programId: "c" },
    {
      ...base,
      id: "4",
      programId: "a",
      status: "In progress" as const,
      due: "2026-11-15",
    },
    { ...base, id: "5", programId: "a", owner: "jamie" },
  ];
  const mine = tasks.filter((task) => task.owner === "alex");
  const ids = (filters: Partial<typeof emptyFilters>) =>
    filterTasks(mine, programs, { ...emptyFilters, ...filters }).map(
      (task) => task.id,
    );
  assert.deepEqual(
    locationOptions(programs, { region: "west", state: "wa" }, "city"),
    [["seattle", "Seattle"]],
  );
  assert.deepEqual(
    changeLocationFilter(
      { region: "west", state: "wa", city: "seattle" },
      "region",
      "east",
    ),
    { region: "east" },
  );
  assert.deepEqual(ids({ location: { region: "west" } }), ["4", "1", "2"]);
  assert.deepEqual(ids({ location: { state: "wa" } }), ["4", "1"]);
  assert.deepEqual(ids({ location: { city: "portland" } }), ["2"]);
  assert.deepEqual(ids({ program: "c" }), ["3"]);
  assert.deepEqual(ids({ status: "In progress" }), ["4"]);
  assert.deepEqual(ids({ from: "2026-11-15" }), ["4"]);
  assert.deepEqual(ids({ to: "2026-11-13" }), ["1", "2", "3"]);
  assert.deepEqual(ids({ query: "missing" }), []);
  assert.deepEqual(ids({ sort: "city" }), ["4", "3", "2", "1"]);
  const selected = {
    ...emptyFilters,
    location: { region: "west", state: "wa", city: "seattle" },
    program: "a",
    status: "Done",
    from: "2026-11-13",
    to: "2026-11-13",
    query: " GUIDE ",
  };
  const list = filterTasks(mine, programs, selected);
  assert.deepEqual(
    list.map((task) => task.id),
    ["1"],
  );
  assert.deepEqual(
    taskEntries(list, programs).map((entry) => entry.id),
    ["1"],
  );
  assert.equal(taskEntries(list, programs)[0].background, programColor(programs[0]));
  assert.deepEqual(ids({ ...selected, ...emptyFilters }), ["4", "1", "2", "3"]);
  assert.deepEqual(ids({ from: "2026-11-15", to: "2026-11-13" }), []);
});

test("urgency and status sorts keep completed tasks last and preserve explicit sorting choices", async () => {
  const { sortTasks } = await import("../lib/task-filters.ts");
  const seed = initialStore();
  const base = seed.tasks[0];
  const tasks = [
    { ...base, id: "done", due: "2026-01-01", status: "Done" as const },
    { ...base, id: "later", due: "2026-12-01", status: "In progress" as const },
    {
      ...base,
      id: "urgent",
      due: "2026-02-01",
      status: "Not started" as const,
    },
    { ...base, id: "undated", due: "", status: "Not started" as const },
  ];
  const original = [...tasks];
  assert.deepEqual(
    sortTasks(tasks, seed.programs).map((task) => task.id),
    ["urgent", "later", "undated", "done"],
  );
  assert.deepEqual(
    sortTasks(tasks, seed.programs, "status").map((task) => task.id),
    ["later", "urgent", "undated", "done"],
  );
  assert.deepEqual(
    sortTasks(tasks, seed.programs, "deadline").map((task) => task.id),
    ["done", "urgent", "later", "undated"],
  );
  assert.deepEqual(tasks, original);
  const selected = filterTasks(tasks, seed.programs, {
    ...emptyFilters,
    status: "Not started",
  });
  assert.deepEqual(
    selected.map((task) => task.id),
    ["urgent", "undated"],
  );
  assert.deepEqual(
    taskEntries(selected, seed.programs).map((item) => item.id),
    selected.map((task) => task.id),
  );
});
