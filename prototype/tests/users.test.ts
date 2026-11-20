import { test } from "node:test";
import assert from "node:assert/strict";
import { initialStore, type User } from "../lib/model.ts";
import {
  canAccessProgram,
  managedUsers,
  rolesFor,
  saveUser,
  setUserActive,
  grantAssignedPartnerAccess,
} from "../lib/users.ts";

const externalInput = {
  name: "  Morgan Diaz  ",
  email: "MORGAN@PARTNER.ORG",
  role: "Pool Site Coordinator",
  access: "External Partner" as const,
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

test("NMU staff use fixed roles and all-project access", () => {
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
  assert.throws(() => saveUser(store, {
    ...externalInput,
    email: "admin@partner.org",
    access: "Admin",
  }, "partner-admin"), /External partners/);
  const staff = saveUser(store, {
    ...externalInput,
    email: "staff@nmu.org",
    role: "Program Assistant",
    organizationType: "NMU",
    organizationName: "NMU",
    access: "Staff",
  }, "staff");
  assert.equal(canAccessProgram(managedUsers(staff).find(user=>user.id==="staff")!,"p2"),true);
  assert.throws(
    () =>
      saveUser(
        store,
        {
          ...managedUsers(store).find((user) => user.id === "alex")!,
          access: "Staff",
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
    user.id === "alex" ? user : { ...user, access: user.organizationType === "NMU" ? "Staff" as const : "External Partner" as const },
  );
  assert.throws(
    () => setUserActive({ ...store, users: onlyAdmin }, "alex", false, "someone-else"),
    /at least one active administrator/,
  );
});

test("external partner can start without projects and receives scope when assigned", () => {
  const store=initialStore();
  const withoutProjects=saveUser(store,{...externalInput,organizationName:"",projectAccess:[]},"morgan");
  const partner=managedUsers(withoutProjects).find(user=>user.id==="morgan")!;
  assert.equal(partner.organizationName,"");
  assert.equal(canAccessProgram(partner,"p1"),false);
  const granted=grantAssignedPartnerAccess(withoutProjects,"p1",[{...store.tasks[0],owner:"morgan"}]);
  assert.equal(canAccessProgram(managedUsers(granted).find(user=>user.id==="morgan")!,"p1"),true);
  assert.equal(canAccessProgram(managedUsers(granted).find(user=>user.id==="morgan")!,"p2"),false);
});

test("saved legacy access labels migrate to the three current levels", () => {
  const store = initialStore();
  const legacy = {
    ...store,
    users: managedUsers(store).map(user => ({
      ...user,
      access: user.id === "alex" ? "Administrator" : "Task Collaborator",
    })) as unknown as User[],
  };
  const current = managedUsers(legacy);
  assert.equal(current.find(user => user.id === "alex")?.access, "Admin");
  assert.equal(current.find(user => user.id === "jamie")?.access, "Staff");
  assert.equal(current.find(user => user.id === "jordan")?.access, "External Partner");
});
