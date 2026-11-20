import test from "node:test";
import assert from "node:assert/strict";
import { PERMISSIONS_HASH, PERMISSIONS_PAGE, permissionPageFromHash } from "../lib/permissions-navigation.ts";
import { initialStore } from "../lib/model.ts";
import { managedUsers, saveUser } from "../lib/users.ts";

test("permissions bookmark resolves consistently while unrelated hashes stay on the dashboard", () => {
  assert.equal(permissionPageFromHash(PERMISSIONS_HASH), PERMISSIONS_PAGE);
  for (const hash of ["", "#", "#admin", "#user-permissions-extra"]) {
    assert.equal(permissionPageFromHash(hash), "Dashboard");
  }
});

test("editing a work role preserves the separately assigned permission and task ownership", () => {
  const store = initialStore();
  const collaborator = managedUsers(store).find(user => user.id === "jamie")!;
  const next = saveUser(store, {...collaborator, role: "Executive Director"}, collaborator.id);
  assert.equal(managedUsers(next).find(user => user.id === collaborator.id)?.access, "Task Collaborator");
  assert.equal(next.tasks, store.tasks);
  assert.equal(managedUsers(next).find(user => user.id === "alex")?.access, "Administrator");
});
