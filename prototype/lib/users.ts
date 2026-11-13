import {
  nmuRoles,
  users as defaultUsers,
  type Store,
  type User,
} from "./model.ts";

export type UserInput = Omit<User, "id" | "initials">;

export function managedUsers(store: Store): User[] {
  return store.users?.length ? store.users : defaultUsers;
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
    user.access === "Administrator" ||
    user.projectAccess === "all" ||
    user.projectAccess.includes(programId)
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
  if (!name || !role || !organizationName || !/^\S+@\S+\.\S+$/.test(email))
    throw new Error("Enter a name, valid email, role, and organization.");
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
    previous.access === "Administrator" &&
    input.access !== "Administrator" &&
    list.filter((user) => user.active && user.access === "Administrator")
      .length === 1
  )
    throw new Error("Keep at least one active administrator.");
  const projectAccess =
    input.access === "Administrator" ? "all" : input.projectAccess;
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
    target.access === "Administrator" &&
    list.filter((user) => user.active && user.access === "Administrator")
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
