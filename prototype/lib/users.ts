import {
  nmuRoles,
  users as defaultUsers,
  type Store,
  type Task,
  type User,
} from "./model.ts";

export type UserInput = Omit<User, "id" | "initials">;

export function managedUsers(store: Store): User[] {
  return (store.users?.length ? store.users : defaultUsers).map((user) => ({
    ...user,
    access: (user.access as string) === "Task Collaborator"
      ? user.organizationType === "NMU" ? "Staff" : "External Partner"
      : (user.access as string) === "Administrator" ? "Admin" : user.access,
  }));
}

export function grantAssignedPartnerAccess(store: Store, programId: string, tasks: Task[]): Store {
  const assigned = new Set(tasks.map(task => task.owner).filter(Boolean));
  return {
    ...store,
    users: managedUsers(store).map(user =>
      user.organizationType === "External" && assigned.has(user.id)
        ? { ...user, projectAccess: [...new Set([...(user.projectAccess === "all" ? [] : user.projectAccess),programId])] }
        : user,
    ),
  };
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function rolesFor(store: Store) {
  return Array.from(
    new Set([
      ...nmuRoles,
      ...(store.customRoles || []),
      ...managedUsers(store).map((user) => user.role),
    ]),
  ).sort((a, b) => a.localeCompare(b));
}

export function canAccessProgram(user: User, programId: string) {
  return (
    user.access === "Admin" || user.access === "Staff" ||
    (user.projectAccess !== "all" && user.projectAccess.includes(programId))
  );
}

export function saveUser(
  store: Store,
  input: UserInput,
  id = crypto.randomUUID(),
): Store {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const role = input.role.trim();
  const organizationName =
    input.organizationType === "NMU"
      ? "NMU"
      : input.organizationName.trim();
  if (!name || !role || !/^\S+@\S+\.\S+$/.test(email))
    throw new Error("Enter a name, valid email, and role.");
  if (
    input.organizationType === "NMU" &&
    !nmuRoles.includes(role as (typeof nmuRoles)[number])
  )
    throw new Error("NMU staff must use one of the defined NMU roles.");
  const list = managedUsers(store);
  if (list.some((user) => user.id !== id && user.email.toLowerCase() === email))
    throw new Error("That login email is already assigned to another user.");
  const previous = list.find((user) => user.id === id);
  if (
    previous?.active &&
    previous.access === "Admin" &&
    input.access !== "Admin" &&
    list.filter((user) => user.active && user.access === "Admin")
      .length === 1
  )
    throw new Error("Keep at least one active administrator.");
  if (input.organizationType === "External" && input.access !== "External Partner")
    throw new Error("External partners use External Partner access.");
  if (input.organizationType === "NMU" && input.access === "External Partner")
    throw new Error("NMU staff use Staff or Admin access.");
  const projectAccess = input.access === "External Partner" ?
    input.projectAccess === "all" ? [] : input.projectAccess : "all";
  if (
    projectAccess !== "all" &&
    projectAccess.some(
      (programId) => !store.programs.some((program) => program.id === programId),
    )
  )
    throw new Error("Choose only projects that still exist.");
  const next: User = {
    ...input,
    id,
    name,
    email,
    role,
    organizationName,
    initials: initials(name),
    projectAccess,
  };
  const exists = list.some((user) => user.id === id);
  const nextUsers = exists
    ? list.map((user) => (user.id === id ? next : user))
    : [...list, next];
  const customRoles = nmuRoles.includes(role as (typeof nmuRoles)[number])
    ? store.customRoles || []
    : Array.from(new Set([...(store.customRoles || []), role])).sort((a, b) =>
        a.localeCompare(b),
      );
  return { ...store, users: nextUsers, customRoles };
}

export function setUserActive(
  store: Store,
  id: string,
  active: boolean,
  actorId: string,
): Store {
  const list = managedUsers(store);
  const target = list.find((user) => user.id === id);
  if (!target || target.active === active) return store;
  if (!active && id === actorId)
    throw new Error("You cannot deactivate the account you are currently using.");
  if (
    !active &&
    target.access === "Admin" &&
    list.filter((user) => user.active && user.access === "Admin")
      .length === 1
  )
    throw new Error("Keep at least one active administrator.");
  return {
    ...store,
    users: list.map((user) =>
      user.id === id ? { ...user, active } : user,
    ),
  };
}
