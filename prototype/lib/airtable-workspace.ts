import { createHash } from "node:crypto";
import { editTask } from "./history.ts";
import type { Store, User, Program, Task, Profile, Step } from "./model.ts";

type Fields = Record<string, unknown>;
export type Row = { id: string; fields: Fields };
export type Tables = Record<string, Row[]>;
const core = [
  "Users",
  "Session",
  "Work",
  "Template List",
  "Steps",
  "Site",
  "Region",
  "Roles",
  "Instructors",
  "Workspace Records",
];
export class WorkspaceError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export const connected = () =>
  Boolean(process.env.AIRTABLE_TOKEN && process.env.AIRTABLE_BASE_ID);
let lastRequest = 0;
export async function airtable(path: string, init: RequestInit = {}) {
  const scheduled = Math.max(lastRequest + 220, Date.now());
  lastRequest = scheduled;
  const pause = scheduled - Date.now();
  if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
  const response = await fetch(
    `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}/${path}`,
    {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
      headers: {
        Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    },
  );
  if (!response.ok)
    throw new WorkspaceError(
      502,
      `Airtable request failed (${response.status}). Check configuration and retry.`,
    );
  return response.json();
}
export async function rows(table: string): Promise<Row[]> {
  const result: Row[] = [];
  let offset = "";
  do {
    const page = await airtable(
      `${encodeURIComponent(table)}?pageSize=100${offset ? `&offset=${encodeURIComponent(offset)}` : ""}`,
    );
    result.push(...page.records);
    offset = page.offset || "";
  } while (offset);
  return result;
}
const text = (row: Row | undefined, name: string) =>
  String(row?.fields[name] ?? "");
const links = (row: Row, name: string): string[] =>
  Array.isArray(row.fields[name]) ? (row.fields[name] as string[]) : [];
const key = (row: Row) => text(row, "Workspace ID") || row.id;
function metadata<T>(row: Row): Partial<T> {
  const raw = text(row, "Workspace Data");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new WorkspaceError(
      502,
      "Airtable contains invalid Workspace Data. Ask an administrator to repair the record.",
    );
  }
}
const active = (rows: Row[]) =>
  rows.filter((row) => !row.fields["Workspace Deleted"]);
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();
export function decode(tables: Tables): Store {
  const list = (name: string) => active(tables[name] || []);
  const find = (name: string, id?: string) =>
    list(name).find((row) => row.id === id);
  const reference = (name: string, id?: string) => {
    const row = find(name, id);
    return row ? key(row) : "";
  };
  const users: User[] = list("Users").map((row) => {
    const data = metadata<User>(row);
    const name =
      [text(row, "First Name"), text(row, "Last Name")]
        .filter(Boolean)
        .join(" ") ||
      data.name ||
      text(row, "Email Address");
    return {
      id: key(row),
      initials: initials(name),
      role:
        data.role ||
        links(row, "Roles")
          .map((id) => text(find("Roles", id), "Role Name"))
          .join(", ") ||
        "Team member",
      organizationType: data.organizationType || "NMU",
      organizationName: data.organizationName || "NMU",
      projectAccess: data.projectAccess || "all",
      ...data,
      name,
      email: text(row, "Email Address").toLowerCase(),
      access: (text(row, "Workspace Access") ||
        data.access ||
        "Staff") as User["access"],
      active: text(row, "Status") !== "Inactive",
    };
  });
  const templates: Profile[] = list("Template List").map((row) => ({
    type: "Swim Safely Series",
    ...metadata<Profile>(row),
    id: key(row),
    name: text(row, "List Name (Unique)"),
    steps: [],
  }));
  const steps = (tables.Steps || []).map((row) => {
    const data = metadata<Step & { stepId?: string }>(row);
    const days = Number(row.fields.Days || 0);
    return {
      row,
      step: {
        role: links(row, "Roles")
          .map((id) => text(find("Roles", id), "Role Name"))
          .join(", "),
        phase:
          days > 0
            ? "Before program"
            : days < 0
              ? "After program"
              : "During program",
        ...data,
        id: data.stepId || data.id || row.id,
        name: text(row, "Short Description"),
        description: text(row, "Long Description"),
        offset: -days,
        prerequisite:
          data.prerequisite ||
          metadata<Step>(
            find("Steps", links(row, "Dependancies")[0]) || {
              id: "",
              fields: {},
            },
          ).id ||
          links(row, "Dependancies")[0] ||
          undefined,
      } as Step,
    };
  });
  for (const template of templates) {
    const source = list("Template List").find(
      (row) => key(row) === template.id,
    )!;
    template.steps = steps
      .filter((item) => !item.row.fields["Workspace Deleted"] && links(item.row, "Template").includes(source.id))
      .map((item) => item.step);
  }
  const programs: Program[] = list("Session").map((row) => {
    const data = metadata<Program>(row);
    const site = find("Site", links(row, "Site")[0]);
    const region = site && find("Region", links(site, "Region")[0]);
    const location = text(site, "Program Location");
    const match = location.match(/^(.*?)\s+([A-Z]{2})$/);
    return {
      type: "Swim Safely Series",
      city: match?.[1] || location,
      state: match?.[2] || "",
      region: text(region, "Name"),
      siteId: site?.id || "",
      profileId: templates.find((template) => template.steps.length)?.id || "",
      ...data,
      id: key(row),
      name: text(row, "Workspace Name") || text(row, "Session Name"),
      start: text(row, "Start Date"),
    };
  });
  const tasks: Task[] = list("Work")
    .map((row) => {
      const data = metadata<Task>(row);
      const stepRow = (tables.Steps || []).find(step => step.id === links(row, "Steps")[0]);
      const stepData = stepRow ? metadata<Step & { stepId?: string }>(stepRow) : {};
      const stepId = stepRow ? stepData.stepId || stepData.id || stepRow.id : "";
      const step = steps.find((item) => item.step.id === stepId)?.step;
      const status =
        text(row, "Workspace Status") ||
        data.status ||
        (row.fields["Completed Date"] ? "Done" : "Not started");
      return {
        description: step?.description || "",
        role: step?.role || "",
        phase: step?.phase || "Before program",
        dependencies: step?.prerequisite ? [step.prerequisite] : [],
        ...data,
        id: key(row),
        stepId: data.stepId || stepId,
        programId: reference("Session", links(row, "Session")[0]),
        owner: reference("Users", links(row, "Workspace Owner")[0]),
        due:
          text(row, "Workspace Due") ||
          (data.due === "" ? "" : text(row, "Due Date").slice(0, 10)),
        status: status as Task["status"],
        notes: text(row, "Notes"),
        name: text(row, "Workspace Name") || data.name || step?.name || "Task",
      };
    })
    .filter((task) =>
      programs.some((program) => program.id === task.programId),
    );
  for (const task of tasks) {
    const source = list("Work").find((row) => key(row) === task.id)!;
    if (!metadata<Task>(source).dependencies)
      task.dependencies = task.dependencies
        .map(
          (stepId) =>
            tasks.find(
              (candidate) =>
                candidate.programId === task.programId &&
                candidate.stepId === stepId,
            )?.id,
        )
        .filter((id): id is string => Boolean(id));
  }
  const extras = list("Workspace Records").map((row) => ({
    type: text(row, "Type"),
    data: metadata<Record<string, unknown>>(row),
  }));
  return {
    version: 1,
    users,
    programs,
    tasks,
    templates,
    reminders: extras
      .filter((item) => item.type === "reminders")
      .map((item) => item.data) as Store["reminders"],
    history: extras
      .filter((item) => item.type === "history")
      .map((item) => item.data) as Store["history"],
    activity: extras
      .filter((item) => item.type === "activity")
      .map((item) => item.data) as Store["activity"],
    customRoles: (extras.find((item) => item.type === "settings")?.data
      .roles as string[] | undefined) || [
      ...new Set(users.map((user) => user.role)),
    ],
  };
}
export async function loadWorkspace() {
  const tables: Tables = {};
  // A sequential read respects Airtable's per-base rate limit.
  for (const table of core) tables[table] = await rows(table);
  return { tables, store: decode(tables) };
}
export function actorFor(store: Store, email?: string | null) {
  const user = store.users?.find(
    (user) => user.active && user.email.toLowerCase() === email?.toLowerCase(),
  );
  if (!user)
    throw new WorkspaceError(
      403,
      "Your account has not been granted workspace access. Contact an administrator.",
    );
  return user;
}
export function visibleStore(store: Store, actor: User): Store {
  if (actor.access === "Admin") return store;
  const programIds =
    actor.access === "Staff"
      ? new Set(store.programs.map((program) => program.id))
      : new Set(actor.projectAccess === "all" ? [] : actor.projectAccess);
  return {
    ...store,
    programs: store.programs.filter((program) => programIds.has(program.id)),
    tasks: store.tasks.filter(
      (task) =>
        programIds.has(task.programId) &&
        (actor.access === "Staff" || task.owner === actor.id),
    ),
    users: (store.users || []).map((user) =>
      user.id === actor.id
        ? user
        : { ...user, email: "", projectAccess: [], organizationName: "" },
    ),
    templates: [],
    customRoles: [],
    reminders: (store.reminders || []).filter(
      (reminder) => reminder.owner === actor.id,
    ),
    history: (store.history || []).filter(
      (event) =>
        programIds.has(event.programId) &&
        (actor.access === "Staff" || event.actorId === actor.id),
    ),
    activity: store.activity.filter((event) => programIds.has(event.programId)),
  };
}
export function revision(store: Store) {
  return createHash("sha256").update(JSON.stringify(store)).digest("hex");
}
export function authorizeChange(
  current: Store,
  previous: Store,
  proposed: Store,
  actor: User,
): Store {
  if (revision(visibleStore(current, actor)) !== revision(previous))
    throw new WorkspaceError(
      409,
      "Workspace changed. Reload and retry your edit.",
    );
  if (actor.access === "Admin") {
    if (!proposed.users?.some((user) => user.active && user.access === "Admin"))
      throw new WorkspaceError(400, "Keep an active administrator.");
    if (
      !proposed.users.some(
        (user) =>
          user.id === actor.id && user.active && user.access === "Admin",
      )
    )
      throw new WorkspaceError(
        400,
        "Keep your administrator access during this session.",
      );
    return proposed;
  }
  const allowed = new Set([
    "status",
    "notes",
    "resourceUrls",
    "instructor",
    "completedAt",
    "completedBy",
    "completedOn",
    "completedDeadline",
  ]);
  if (
    JSON.stringify({
      ...previous,
      tasks: [],
      reminders: [],
      history: [],
      activity: [],
    }) !==
    JSON.stringify({
      ...proposed,
      tasks: [],
      reminders: [],
      history: [],
      activity: [],
    })
  )
    throw new WorkspaceError(
      403,
      "Only administrators can change workspace structure.",
    );
  if (previous.tasks.length !== proposed.tasks.length)
    throw new WorkspaceError(
      403,
      "Only administrators can create or delete tasks.",
    );
  const updates = new Map(proposed.tasks.map((task) => [task.id, task]));
  for (const task of previous.tasks) {
    const next = updates.get(task.id);
    if (!next) throw new WorkspaceError(403, "Task deletion is restricted.");
    if (JSON.stringify(task) === JSON.stringify(next)) continue;
    if (
      task.owner !== actor.id ||
      current.programs.find((program) => program.id === task.programId)
        ?.archivedAt
    )
      throw new WorkspaceError(
        403,
        "You can update only your assigned active tasks.",
      );
    const fields = new Set([...Object.keys(task), ...Object.keys(next)]);
    for (const field of fields)
      if (
        !allowed.has(field) &&
        JSON.stringify(task[field as keyof Task]) !==
          JSON.stringify(next[field as keyof Task])
      )
        throw new WorkspaceError(
          403,
          "This task field requires an administrator.",
        );
  }
  if (
    (proposed.reminders || []).some(
      (reminder) =>
        reminder.owner !== actor.id ||
        current.reminders?.some(
          (existing) =>
            existing.id === reminder.id && existing.owner !== actor.id,
        ),
    )
  )
    throw new WorkspaceError(403, "Reminders belong to their creator.");
  let nextStore = current;
  for (const task of previous.tasks) {
    const changed = updates.get(task.id)!;
    if (JSON.stringify(task) === JSON.stringify(changed)) continue;
    nextStore = editTask(
      nextStore,
      task.id,
      {
        status: changed.status,
        notes: changed.notes,
        due: task.due,
        owner: task.owner,
        resourceUrls: changed.resourceUrls,
        instructor: changed.instructor,
      },
      actor,
    );
  }
  return {
    ...nextStore,
    reminders: [
      ...(current.reminders || []).filter(
        (reminder) => reminder.owner !== actor.id,
      ),
      ...(proposed.reminders || []),
    ],
  };
}
export function validateStore(value: unknown): asserts value is Store {
  if (!value || typeof value !== "object")
    throw new WorkspaceError(400, "Invalid workspace.");
  const store = value as Store;
  if (
    store.version !== 1 ||
    !["programs", "tasks", "activity", "templates", "users"].every((name) =>
      Array.isArray(store[name as keyof Store]),
    )
  )
    throw new WorkspaceError(400, "Invalid workspace collections.");
  for (const name of [
    "programs",
    "tasks",
    "templates",
    "users",
    "reminders",
    "history",
    "activity",
  ] as const) {
    const records = store[name] || [];
    const ids = new Set<string>();
    for (const item of records) {
      if (
        !item ||
        typeof item.id !== "string" ||
        !/^[A-Za-z0-9_-]{1,160}$/.test(item.id) ||
        ids.has(item.id)
      )
        throw new WorkspaceError(400, "Records need unique valid IDs.");
      ids.add(item.id);
    }
  }
  for (const program of store.programs)
    if (
      typeof program.name !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(program.start)
    )
      throw new WorkspaceError(
        400,
        "Programs need a name and valid start date.",
      );
  for (const task of store.tasks) {
    if (
      typeof task.notes !== "string" ||
      typeof task.name !== "string" ||
      (task.due && !/^\d{4}-\d{2}-\d{2}$/.test(task.due))
    )
      throw new WorkspaceError(400, "Invalid task fields.");
    if (
      !store.programs.some((program) => program.id === task.programId) ||
      !["Not started", "In progress", "Done"].includes(task.status) ||
      (task.owner && !store.users!.some((user) => user.id === task.owner))
    )
      throw new WorkspaceError(
        400,
        "A task has an invalid project, status or owner.",
      );
    if (
      task.resourceUrls?.some((url) => {
        try {
          return !["https:", "http:"].includes(new URL(url).protocol);
        } catch {
          return true;
        }
      })
    )
      throw new WorkspaceError(400, "Links must use HTTP or HTTPS.");
  }
  const emails = new Set<string>();
  for (const user of store.users!) {
    if (
      !["Admin", "Staff", "External Partner"].includes(user.access) ||
      typeof user.email !== "string" ||
      (user.email &&
        (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email) ||
          emails.has(user.email.toLowerCase())))
    )
      throw new WorkspaceError(
        400,
        "Users need valid unique emails and access levels.",
      );
    if (user.email) emails.add(user.email.toLowerCase());
  }
}

// Serialize writes within one server process and reject stale views before updating records.
let writing: Promise<unknown> = Promise.resolve();
export function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = writing.then(operation, operation);
  writing = result.catch(() => {});
  return result;
}
export async function persistWorkspace(
  tables: Tables,
  before: Store,
  next: Store,
) {
  const undo: {
    table: string;
    id: string;
    fields: Fields;
    created: boolean;
  }[] = [];
  const lookup = (table: string, id: string) =>
    (tables[table] || []).find(
      (row) => key(row) === id && !row.fields["Workspace Deleted"],
    );
  async function put(
    table: string,
    id: string,
    data: unknown,
    native: Fields,
    kind?: string,
  ) {
    const row = lookup(table, id);
    const fields = {
      ...native,
      "Workspace ID": id,
      "Workspace Data": JSON.stringify(data),
      "Workspace Deleted": false,
      ...(kind ? { Type: kind, Name: id } : {}),
    };
    if (
      row &&
      Object.entries(fields).every(
        ([name, value]) =>
          JSON.stringify(row.fields[name] ?? (value === false ? false : "")) ===
          JSON.stringify(value),
      )
    )
      return;
    const saved = await airtable(
      encodeURIComponent(table) + (row ? `/${row.id}` : ""),
      {
        method: row ? "PATCH" : "POST",
        body: JSON.stringify({ fields, typecast: true }),
      },
    );
    undo.push({
      table,
      id: saved.id,
      fields: row
        ? Object.fromEntries(
            Object.keys(fields).map((name) => [name, row.fields[name] ?? null]),
          )
        : {},
      created: !row,
    });
    if (row) row.fields = { ...row.fields, ...fields };
    else (tables[table] ||= []).push(saved);
  }
  const ref = (table: string, id: string) => {
    const row = lookup(table, id);
    return row ? [row.id] : [];
  };
  async function reconcile<T extends { id: string }>(
    table: string,
    oldItems: T[],
    items: T[],
    fields: (item: T) => Fields,
    kind?: string,
  ) {
    const old = new Map(oldItems.map((item) => [item.id, item]));
    const changed = items.filter(
      (item) => JSON.stringify(old.get(item.id)) !== JSON.stringify(item),
    );
    for (const existing of [true, false]) {
      const selected = changed.filter(
        (item) => Boolean(lookup(table, item.id)) === existing,
      );
      for (let index = 0; index < selected.length; index += 10) {
        const batch = selected.slice(index, index + 10).map((item) => {
          const row = lookup(table, item.id);
          const values = {
            ...fields(item),
            "Workspace ID": item.id,
            "Workspace Data": JSON.stringify(item),
            "Workspace Deleted": false,
            ...(kind ? { Type: kind, Name: item.id } : {}),
          };
          return { item, row, values };
        });
        const result = await airtable(encodeURIComponent(table), {
          method: existing ? "PATCH" : "POST",
          body: JSON.stringify({
            records: batch.map((entry) => ({
              ...(entry.row ? { id: entry.row.id } : {}),
              fields: entry.values,
            })),
            typecast: true,
          }),
        });
        for (let position = 0; position < batch.length; position++) {
          const entry = batch[position];
          const saved = result.records[position];
          undo.push({
            table,
            id: saved.id,
            fields: entry.row
              ? Object.fromEntries(
                  Object.keys(entry.values).map((name) => [
                    name,
                    entry.row!.fields[name] ?? null,
                  ]),
                )
              : {},
            created: !entry.row,
          });
          if (entry.row)
            entry.row.fields = { ...entry.row.fields, ...entry.values };
          else (tables[table] ||= []).push(saved);
        }
      }
    }
    const removed = oldItems
      .filter((item) => !items.some((candidate) => candidate.id === item.id))
      .map((item) => lookup(table, item.id))
      .filter((row): row is Row => Boolean(row));
    for (let index = 0; index < removed.length; index += 10) {
      const batch = removed.slice(index, index + 10);
      await airtable(encodeURIComponent(table), {
        method: "PATCH",
        body: JSON.stringify({
          records: batch.map((row) => ({
            id: row.id,
            fields: { "Workspace Deleted": true },
          })),
        }),
      });
      for (const row of batch) {
        undo.push({
          table,
          id: row.id,
          fields: { "Workspace Deleted": false },
          created: false,
        });
        row.fields["Workspace Deleted"] = true;
      }
    }
  }
  try {
    for (const user of next.users || []) {
      if (
        !user.role ||
        (tables.Roles || []).some((row) => text(row, "Role Name") === user.role)
      )
        continue;
      await put(
        "Roles",
        crypto.randomUUID(),
        { name: user.role },
        { "Role Name": user.role, Status: "Active" },
      );
    }
    for (const program of next.programs) {
      if (
        JSON.stringify(
          before.programs.find((item) => item.id === program.id),
        ) === JSON.stringify(program)
      )
        continue;
      let region = (tables.Region || []).find(
        (row) => text(row, "Name") === program.region,
      );
      if (!region && program.region) {
        await put("Region", crypto.randomUUID(), {}, { Name: program.region });
        region = (tables.Region || []).find(
          (row) => text(row, "Name") === program.region,
        );
      }
      const siteId = `site_${program.id}`;
      // Reuse a dedicated site on subsequent edits. Existing course sites remain untouched.
      await put(
        "Site",
        siteId,
        {},
        {
          "Program Name": program.name,
          "Program Location": [program.city, program.state]
            .filter(Boolean)
            .join(" "),
          Region: region ? [region.id] : [],
        },
      );
    }
    await reconcile("Users", before.users || [], next.users || [], (user) => ({
      "Email Address": user.email,
      "First Name": user.name.split(" ")[0],
      "Last Name": user.name.split(" ").slice(1).join(" "),
      Status: user.active ? "Active" : "Inactive",
      "Workspace Access": user.access,
      Roles: (tables.Roles || [])
        .filter((row) => text(row, "Role Name") === user.role)
        .map((row) => row.id),
    }));
    await reconcile(
      "Template List",
      before.templates || [],
      next.templates || [],
      (profile) => ({ "List Name (Unique)": profile.name }),
    );
    const flat = (store: Store) =>
      (store.templates || []).flatMap((profile) =>
        profile.steps.map((step) => ({
          ...step,
          id: `${profile.id}__${step.id}`,
          stepId: step.id,
          profileId: profile.id,
        })),
      );
    const stepItems = flat(next);
    await reconcile("Steps", flat(before), stepItems, (step) => ({
      "Short Description": step.name,
      "Long Description": step.description || "",
      Days: -step.offset,
      Template: ref("Template List", step.profileId),
    }));
    // Linked prerequisite records may be created in the same template save.
    // Resolve links only after every new step has an Airtable record ID.
    await reconcile("Steps", flat(before), stepItems, (step) => ({
      Dependancies: step.prerequisite
        ? ref("Steps", `${step.profileId}__${step.prerequisite}`)
        : [],
    }));
    await reconcile("Session", before.programs, next.programs, (program) => ({
      "Workspace Name": program.name,
      "Start Date": program.start || null,
      Site: ref("Site", `site_${program.id}`).length
        ? ref("Site", `site_${program.id}`)
        : ref("Site", program.siteId),
    }));
    await reconcile(
      "Site",
      before.programs.map((program) => ({ id: `site_${program.id}` })),
      next.programs.map((program) => ({ id: `site_${program.id}` })),
      () => ({}),
    );
    await reconcile("Work", before.tasks, next.tasks, (task) => ({
      "Task ID": task.id,
      "Workspace Name": task.name,
      Notes: task.notes,
      "Workspace Status": task.status,
      "Workspace Due": task.due || null,
      "Workspace Owner": ref("Users", task.owner),
      Session: ref("Session", task.programId),
      Steps: ref(
        "Steps",
        `${next.programs.find((program) => program.id === task.programId)?.profileId}__${task.stepId}`,
      ),
      "Completed Date": task.completedOn || null,
    }));
    if (JSON.stringify(before.customRoles) !== JSON.stringify(next.customRoles))
      await put(
        "Workspace Records",
        "workspace-settings",
        { roles: next.customRoles || [] },
        {},
        "settings",
      );
    for (const kind of ["reminders", "history", "activity"] as const)
      await reconcile(
        "Workspace Records",
        (before[kind] || []) as { id: string }[],
        (next[kind] || []) as { id: string }[],
        () => ({}),
        kind,
      );
  } catch (error) {
    let recoveryFailed = false;
    for (const change of undo.reverse()) {
      try {
        await airtable(`${encodeURIComponent(change.table)}/${change.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            fields: change.created
              ? { "Workspace Deleted": true }
              : change.fields,
          }),
        });
      } catch {
        recoveryFailed = true;
      }
    }
    if (recoveryFailed)
      throw new WorkspaceError(
        502,
        "Save interrupted and recovery is incomplete. Reload and contact an administrator before retrying.",
      );
    throw error;
  }
}
