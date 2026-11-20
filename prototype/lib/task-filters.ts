import { matchesLocation, type LocationFilters } from "./program-management.ts";
import { addDays, today, overdue, type Program, type Task } from "./model.ts";

export function isDate(value: string | undefined | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00Z");
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}
export function dateLabel(value: string) {
  return isDate(value)
    ? new Date(value + "T12:00:00Z").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "No date";
}
export function monthShift(month: string, offset: number) {
  const d = new Date(month + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 7);
}
export function monthCells(month: string) {
  const first = month + "-01";
  const weekday = new Date(first + "T12:00:00Z").getUTCDay();
  const next = monthShift(month, 1) + "-01";
  const days = new Date(next + "T12:00:00Z");
  days.setUTCDate(0);
  const count = Math.ceil((weekday + days.getUTCDate()) / 7) * 7;
  return Array.from({ length: count }, (_, i) => addDays(first, i - weekday));
}
export type TaskFilters = {
  location: LocationFilters;
  program: string;
  from: string;
  to: string;
  query: string;
  status: string;
  sort: string;
};
export const emptyFilters: TaskFilters = {
  location: {},
  program: "all",
  from: "",
  to: "",
  query: "",
  status: "All tasks",
  sort: "urgency",
};
export function rangeError(f: Pick<TaskFilters, "from" | "to">) {
  return f.from && f.to && f.to < f.from
    ? "End date must be on or after start date."
    : "";
}
export function filterTasks(
  tasks: Task[],
  programs: Program[],
  f: TaskFilters,
  owner?: string,
  date = today(),
) {
  if (rangeError(f)) return [];
  const byId = new Map(programs.map((p) => [p.id, p]));
  const filtered = tasks.filter((t) => {
    if (owner !== undefined && t.owner !== owner) return false;
    const p = byId.get(t.programId);
    if (
      (p
        ? !matchesLocation(p, f.location)
        : Object.values(f.location).some((value) => value !== undefined)) ||
      (f.program !== "all" && t.programId !== f.program)
    )
      return false;
    if (
      (f.from || f.to) &&
      (!isDate(t.due) || (f.from && t.due < f.from) || (f.to && t.due > f.to))
    )
      return false;
    if (
      !`${t.name} ${p?.name || ""} ${t.role}`
        .toLowerCase()
        .includes(f.query.trim().toLowerCase())
    )
      return false;
    return (
      f.status === "All tasks" ||
      t.status === f.status ||
      (f.status === "Overdue" && overdue(t, date)) ||
      (f.status === "Unassigned" && !t.owner) ||
      (f.status === "Needs attention" &&
        t.status !== "Done" &&
        (overdue(t, date) || !t.owner)) ||
      (f.status === "Due this week" &&
        t.status !== "Done" &&
        isDate(t.due) &&
        t.due >= date &&
        t.due <= addDays(date, 7))
    );
  });
  return sortTasks(filtered, programs, f.sort);
}

export function sortTasks(
  tasks: Task[],
  programs: Program[],
  sort = "urgency",
) {
  const byId = new Map(programs.map((program) => [program.id, program]));
  const statusOrder = { "In progress": 0, "Not started": 1, Done: 2 };
  return [...tasks].sort((a, b) => {
    const deadline = (isDate(a.due) ? a.due : "9999-12-31").localeCompare(
      isDate(b.due) ? b.due : "9999-12-31",
    );
    if (sort === "urgency") {
      return (
        Number(a.status === "Done") - Number(b.status === "Done") ||
        deadline ||
        statusOrder[a.status] - statusOrder[b.status] ||
        a.id.localeCompare(b.id)
      );
    }
    if (sort === "status") {
      return (
        statusOrder[a.status] - statusOrder[b.status] ||
        deadline ||
        a.id.localeCompare(b.id)
      );
    }
    const p = byId.get(a.programId),
      q = byId.get(b.programId);
    const location =
      sort === "state"
        ? (p?.state || "\uffff").localeCompare(q?.state || "\uffff") ||
          (p?.city || "\uffff").localeCompare(q?.city || "\uffff")
        : sort === "city"
          ? (p?.city || "\uffff").localeCompare(q?.city || "\uffff") ||
            (p?.state || "\uffff").localeCompare(q?.state || "\uffff")
          : 0;
    return location || deadline || a.id.localeCompare(b.id);
  });
}

export type CalendarEntry = {
  id: string;
  date: string;
  title: string;
  detail: string;
  background: string;
  accent: string;
};
const calendarPalette = [
  { background: "#e6f3f8", accent: "#247b9a" },
  { background: "#eeeafb", accent: "#6555a5" },
  { background: "#e5f3ec", accent: "#367d5c" },
  { background: "#faeedf", accent: "#a96325" },
  { background: "#f8e8ee", accent: "#a84e70" },
  { background: "#e8eef9", accent: "#456ba8" },
];
function paletteFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return calendarPalette[hash % calendarPalette.length];
}
function programCalendarColor(program: Program | undefined) {
  const fallback = paletteFor(program?.id || "unknown");
  return {
    background: program?.color || fallback.background,
    accent: fallback.accent,
  };
}
export function taskEntries(
  tasks: Task[],
  programs: Program[],
): CalendarEntry[] {
  const byId = new Map(programs.map((p) => [p.id, p]));
  return tasks.map((t) => {
    const program = byId.get(t.programId),
      color = programCalendarColor(program);
    return {
      id: t.id,
      date: t.due || "",
      title: t.name,
      detail: `${program?.name || "Unknown program"} · ${t.status}`,
      ...color,
    };
  });
}
