import { test } from "node:test";
import assert from "node:assert/strict";
import { initialStore, type User } from "../lib/model.ts";
import {
  canAccessProgram,
  managedUsers,
  rolesFor,
  saveUser,
  setUserActive,
} from "../lib/users.ts";

const externalInput = {
  name: "  Morgan Diaz  ",
  email: "MORGAN@PARTNER.ORG",
  role: "Pool Site Coordinator",
  access: "Task Collaborator" as const,
  organizationType: "External" as const,
  organizationName: "  Neighborhood Pool  ",
  projectAccess: ["p1"],
  active: true,
};

test("collaborators save normalized contact data and reusable custom roles", () => {
  const store = initialStore();
  const next = saveUser(store, externalInput, "morgan");
  const saved = managedUsers(next).find((user) => user.id === "morgan")!;
  assert.equal(saved.name, "Morgan Diaz");
  assert.equal(saved.initials, "MD");
  assert.equal(saved.email, "morgan@partner.org");
  assert.equal(saved.organizationName, "Neighborhood Pool");
  assert.deepEqual(saved.projectAccess, ["p1"]);
  assert.ok(rolesFor(next).includes("Pool Site Coordinator"));
  assert.throws(
    () => saveUser(next, { ...externalInput, name: "Duplicate" }, "duplicate"),
    /already assigned/,
  );
});

test("NMU staff use fixed roles and administrators always receive all-project access", () => {
  const store = initialStore();
  assert.throws(
    () =>
      saveUser(
        store,
        {
          ...externalInput,
          organizationType: "NMU",
          organizationName: "NMU",
        },
        "invalid-nmu",
      ),
    /defined NMU roles/,
  );
  const next = saveUser(
    store,
    {
      ...externalInput,
      email: "admin@partner.org",
      access: "Administrator",
      projectAccess: ["p1"],
    },
    "partner-admin",
  );
  assert.equal(
    managedUsers(next).find((user) => user.id === "partner-admin")
      ?.projectAccess,
    "all",
  );
  assert.throws(
    () =>
      saveUser(
        store,
        {
          ...managedUsers(store).find((user) => user.id === "alex")!,
          access: "Task Collaborator",
        },
        "alex",
      ),
    /at least one active administrator/,
  );
});

test("project scope does not replace task assignment and account history is preserved on deactivation", () => {
  const store = initialStore();
  const jordan = managedUsers(store).find((user) => user.id === "jordan")!;
  assert.equal(canAccessProgram(jordan, "p1"), true);
  assert.equal(canAccessProgram(jordan, "p2"), false);
  const next = setUserActive(store, "jordan", false, "alex");
  assert.equal(managedUsers(next).find((user) => user.id === "jordan")?.active, false);
  assert.equal(next.tasks, store.tasks);
  assert.throws(() => setUserActive(store, "alex", false, "alex"), /currently using/);

  const onlyAdmin: User[] = managedUsers(store).map((user) =>
    user.id === "alex" ? user : { ...user, access: "Task Collaborator" },
  );
  assert.throws(
    () => setUserActive({ ...store, users: onlyAdmin }, "alex", false, "someone-else"),
    /at least one active administrator/,
  );
});
