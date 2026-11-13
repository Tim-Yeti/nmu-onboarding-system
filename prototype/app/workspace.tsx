"use client";
import { useEffect, useState } from "react";
import Templates from "./templates";
import MyTaskFilters from "./my-task-filters";
import { DeleteConfirmation, LocationControls } from "./program-controls";
import {
  deleteProgram,
  deleteTemplate,
  matchesLocation,
  programLocation,
  type LocationFilters,
} from "@/lib/program-management";
import TaskAttachments from "./task-attachments";
import { demoAttachments } from "@/lib/demo-attachments";
import { browserWorkspaceData } from "@/lib/workspace-data";
import { resourceUrls, saveTemplate } from "@/lib/member2";
import {
  LayoutDashboard,
  Layers,
  CheckSquare,
  Plus,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Waves,
  MapPin,
  CalendarDays,
  Search,
  X,
  RotateCcw,
  Info,
  Check,
  Clock,
  Users,
  UserRoundCog,
  AlertCircle,
} from "lucide-react";
import {
  users,
  profiles,
  validProgramStart,
  programColor,
  createCustomTask,
  removeTask,
  initialStore,
  generateTasks,
  progress,
  overdue,
  today,
  addDays,
  type Store,
  type Profile,
  type Program,
  type Task,
  type Status,
  type ProgramType,
  type User,
} from "@/lib/model";
import UserManagement from "@/components/UserManagement";
import { canAccessProgram, managedUsers } from "@/lib/users";
import ProjectHistory, {
  CompletionSummary,
} from "@/components/ProjectHistory";
import TaskFilterControls from "@/components/TaskFilters";
import {
  dateLabel,
  emptyFilters,
  filterTasks,
  type TaskFilters,
} from "@/lib/workspace";
import {
  archiveProgram,
  completionMetrics,
  editTask as applyTaskEdit,
} from "@/lib/history";
const KEY = "nmu-feedback-v2";
function Badge({ task }: { task: Task }) {
  return (
    <span
      className={`badge ${task.status === "Done" ? "done" : overdue(task) ? "late" : task.status === "In progress" ? "doing" : "waiting"}`}
    >
      <span />
      {task.status === "Done"
        ? "Done"
        : overdue(task)
          ? `${task.status} · Overdue`
          : task.status}
    </span>
  );
}
export default function Home({
  storageKey = KEY,
  signedIn = false,
  demo = false,
}: {
  storageKey?: string;
  signedIn?: boolean;
  demo?: boolean;
}) {
  const [store, setStore] = useState<Store | null>(null),
    [userId, setUserId] = useState("alex"),
    [page, setPage] = useState("Dashboard"),
    [selected, setSelected] = useState<string | null>(null),
    [addingTask, setAddingTask] = useState(false),
    [create, setCreate] = useState(false),
    [editingProgram, setEditingProgram] = useState<Program | null>(null),
    [deletingProgram, setDeletingProgram] = useState<Program | null>(null),
    [location, setLocation] = useState<LocationFilters>({}),
    [editing, setEditing] = useState<string | null>(null),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All tasks"),
    [toast, setToast] = useState(""),
    [storageWarning, setStorageWarning] = useState(""),
    [projectFilter, setProjectFilter] = useState("all"),
    [reminderTitle, setReminderTitle] = useState(""),
    [reminderDate, setReminderDate] = useState(today()),
    [taskFilters, setTaskFilters] = useState<TaskFilters>({ ...emptyFilters }),
    [detailView, setDetailView] = useState<"Tasks" | "History">("Tasks");
  const availableUsers = store ? managedUsers(store) : users,
    user = availableUsers.find((u) => u.id === userId) || availableUsers[0],
    admin = user.access === "Administrator";
  useEffect(() => {
    try {
      setStore(browserWorkspaceData(localStorage, storageKey).load());
    } catch {
      setStore(initialStore());
      setStorageWarning(
        "Saved demo data could not be loaded. A fresh sample workspace is shown.",
      );
    }
  }, []);
  useEffect(() => {
    if (store)
      try {
        browserWorkspaceData(localStorage, storageKey).save(store);
      } catch {
        setToast("");
        setStorageWarning(
          "Save failed: browser storage is unavailable. Current changes will be lost on refresh.",
        );
      }
  }, [store]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    if (store && !admin && page === "Roles & Permissions")
      setPage("Dashboard");
  }, [admin, page, store]);
  function navigate(next: string) {
    setTaskFilters({ ...emptyFilters });
    setDetailView("Tasks");
    setProjectFilter("all");
    setPage(next);
    setSelected(null);
    setQuery("");
    setFilter("All tasks");
  }
  function changeUser(id: string) {
    setTaskFilters({ ...emptyFilters });
    setDetailView("Tasks");
    setProjectFilter("all");
    setUserId(id);
    setSelected(null);
    setEditing(null);
    setCreate(false);
    setEditingProgram(null);
    setDeletingProgram(null);
    setLocation({});
    setAddingTask(false);
    setReminderTitle("");
    setQuery("");
    setFilter("All tasks");
    setPage("Dashboard");
  }
  if (!store)
    return (
      <div className="loading">
        <Waves size={40} />
        Opening your workspace…
      </div>
    );
  const allTasks = store.tasks,
    allPrograms = store.programs,
    programs = allPrograms.filter((p) => !p.archivedAt),
    tasks = allTasks.filter((t) =>
      programs.some((p) => p.id === t.programId && canAccessProgram(user, p.id)),
    ),
    scope = admin ? tasks : tasks.filter((t) => t.owner === userId);
  const allowedPrograms = programs.filter((p) => canAccessProgram(user, p.id));
  const locatedPrograms = allowedPrograms
    .filter((p) => matchesLocation(p, location))
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const locatedIds = new Set(locatedPrograms.map((p) => p.id));
  const homeScope = scope.filter(
      (t) =>
        locatedIds.has(t.programId) &&
        (projectFilter === "all" || t.programId === projectFilter),
    ),
    unfinished = homeScope.filter((t) => t.status !== "Done"),
    late = unfinished.filter((t) => overdue(t));
  const myReminders = (store.reminders || [])
    .filter((r) => r.owner === userId)
    .sort((a, b) => a.due.localeCompare(b.due));
  function openTasks(value: string) {
    navigate(admin ? "Team Tasks" : "My Tasks");
    setProjectFilter(projectFilter);
    setFilter(value);
    setTaskFilters({
      ...emptyFilters,
      program: projectFilter,
      status: value,
    });
  }
  function saveReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!reminderTitle.trim()) return;
    setStore((s) =>
      s
        ? {
            ...s,
            reminders: [
              ...(s.reminders || []),
              {
                id: crypto.randomUUID(),
                owner: userId,
                title: reminderTitle.trim(),
                due: reminderDate,
                done: false,
              },
            ],
          }
        : s,
    );
    setReminderTitle("");
    setToast("Reminder saved in this browser");
  }
  function completeReminder(id: string) {
    setStore((s) =>
      s
        ? {
            ...s,
            reminders: (s.reminders || []).map((r) =>
              r.id === id && r.owner === userId ? { ...r, done: !r.done } : r,
            ),
          }
        : s,
    );
  }

  function deleteTask(id: string) {
    if (!admin) return;
    setStore((s) =>
      s
        ? {
            ...s,
            tasks: removeTask(s.tasks, id),
            activity: [
              {
                id: crypto.randomUUID(),
                programId: s.tasks.find((t) => t.id === id)!.programId,
                at: new Date().toISOString(),
                text: `${user.name} deleted a task`,
              },
              ...s.activity,
            ].slice(0, 30),
          }
        : s,
    );
    setEditing(null);
    setToast("Task deleted");
  }
  const currentProgram = allPrograms.find((p) => p.id === selected && canAccessProgram(user, p.id)),
    editTask = allTasks.find((t) => t.id === editing);

  function saveRecorded(next: Store, message: string) {
    try {
      browserWorkspaceData(localStorage, storageKey).save(next);
      setStore(next);
      setStorageWarning("");
      setToast(message);
      return true;
    } catch {
      setStorageWarning(
        "Save failed: no task changes or history were saved. Please retry.",
      );
      return false;
    }
  }

  function updateTask(
    id: string,
    changes: TaskChanges,
  ) {
    const task = allTasks.find((candidate) => candidate.id === id);
    const program = task
      ? allPrograms.find((candidate) => candidate.id === task.programId)
      : undefined;
    if (!task || !program || !canAccessProgram(user, program.id) || program.archivedAt || (!admin && task.owner !== userId)) return;
    try {
      const changed = applyTaskEdit(
        store!,
        id,
        {
          status: changes.status,
          notes: changes.notes,
          owner: (admin ? changes.details?.owner : undefined) ?? task.owner,
          due: (admin ? changes.details?.due : undefined) ?? task.due,
          resourceUrls: changes.resourceUrls,
          ...(admin ? changes.details : {}),
        },
        user,
      );
      if (changed === store) {
        setEditing(null);
        return;
      }
      const next: Store = {
        ...changed,
        activity: [
          {
            id: crypto.randomUUID(),
            programId: task.programId,
            at: new Date().toISOString(),
            text: `${user.name} updated “${task.name}”`,
          },
          ...changed.activity,
        ].slice(0, 30),
      };
      if (saveRecorded(next, "Task and project history saved")) setEditing(null);
    } catch (error) {
      setStorageWarning(
        error instanceof Error ? error.message : "Task could not be saved.",
      );
    }
  }

  function archiveCurrent() {
    if (
      !currentProgram ||
      currentProgram.archivedAt ||
      !confirm(
        "Archive this project? Its program details and full task history will remain available in Archive History.",
      )
    )
      return;
    saveRecorded(
      archiveProgram(store!, currentProgram.id, user),
      "Project archived. Its full history remains available.",
    );
  }

  const scopedTasks =
    currentProgram
      ? allTasks.filter(
          (t) => t.programId === selected && (admin || t.owner === userId),
        )
      : page === "My Tasks"
        ? tasks.filter((t) => t.owner === userId)
        : scope;
  const locatedTasks = currentProgram ? scopedTasks : scopedTasks.filter((task) => locatedIds.has(task.programId));
  const taskPrograms = allPrograms.filter((p) =>
    scopedTasks.some((t) => t.programId === p.id),
  );
  const visibleTasks = filterTasks(
    locatedTasks,
    allPrograms,
    {
      ...taskFilters,
      query: taskFilters.query || query,
      status:
        taskFilters.status === "All tasks" ? filter : taskFilters.status,
      program:
        taskFilters.program === "all" ? projectFilter : taskFilters.program,
    },
    page === "My Tasks" ? userId : undefined,
  );
  const visiblePrograms = (
    page === "Archive History"
      ? allPrograms.filter((p) => p.archivedAt)
      : locatedPrograms
  ).filter(
    (p) =>
      (projectFilter === "all" || p.id === projectFilter) &&
      (filter !== "Active programs" ||
        progress(allTasks.filter((t) => t.programId === p.id)) < 100) &&
      `${p.name} ${p.city} ${p.state}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  function openProgram(id: string) {
    const program = allPrograms.find((candidate) => candidate.id === id);
    setTaskFilters({ ...emptyFilters });
    setDetailView("Tasks");
    setProjectFilter("all");
    setSelected(id);
    setPage(program?.archivedAt ? "Archive History" : "All Projects");
    setQuery("");
    setFilter("All tasks");
  }
  function taskTable(list: Task[]) {
    return (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Task / program</th>
              <th>Status</th>
              <th>Due date</th>
              <th>Owner</th>
              {currentProgram && <th>Instructor</th>}
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const p = allPrograms.find((p) => p.id === t.programId);
              const owner = availableUsers.find((u) => u.id === t.owner);
              return (
                <tr
                  key={t.id}
                  className="task-row"
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${t.name}`}
                  onClick={() => setEditing(t.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setEditing(t.id);
                    }
                  }}
                >
                  <td>
                    <span className="task-title">{t.name}</span>
                    <small>
                      {p?.name} <span className="muted-dot">·</span> {t.phase}
                    </small>
                  </td>
                  <td>
                    <Badge task={t} />
                  </td>
                  <td className={overdue(t) ? "overdue-text" : ""}>
                    {dateLabel(t.due)}
                  </td>
                  <td>
                    {owner ? (
                      <span className="person">
                        <span className={`avatar ${owner.id}`}>
                          {owner.initials}
                        </span>
                        {owner.name.split(" ")[0]}
                      </span>
                    ) : (
                      <span className="unassigned">Unassigned</span>
                    )}
                  </td>
                  {currentProgram && <td className="instructor-cell">{t.instructor?.name || "—"}</td>}
                  <td>
                    <span className="icon-button" aria-hidden="true">
                      <ChevronRight size={17} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && (
          <div className="empty">
            <CheckSquare />
            <h3>No tasks here</h3>
            <p>Try another filter, or create a program to get started.</p>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("Dashboard");
          }}
        >
          <span className="brand-symbol">
            <Waves size={27} />
          </span>
          <span>
            NO MORE UNDER<small>PROGRAM WORKSPACE</small>
          </span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {[
            { name: "Dashboard", icon: LayoutDashboard },
            { name: "All Projects", icon: Layers },
            { name: "My Tasks", icon: CheckSquare },
            { name: "Templates", icon: Layers },
            { name: "Archive History", icon: Layers },
            { name: "Roles & Permissions", icon: UserRoundCog },
          ]
            .filter(
              (n) =>
                admin ||
                n.name === "My Tasks" ||
                n.name === "Dashboard" ||
                n.name === "All Projects",
            )
            .map((n) => (
              <button
                key={n.name}
                className={page === n.name ? "nav-item active" : "nav-item"}
                onClick={() => navigate(n.name)}
              >
                <n.icon size={19} />
                {!admin && n.name === "All Projects" ? "My Programs" : n.name}
                {n.name === "My Tasks" && (
                  <span className="nav-count">
                    {
                      tasks.filter(
                        (t) => t.owner === userId && t.status !== "Done",
                      ).length
                    }
                  </span>
                )}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          {!admin && (
            <div className="mission">
              <Waves size={25} />
              <p>More time for what matters.</p>
              <small>Helping every child feel safer in the water.</small>
            </div>
          )}
          <div className="demo-label">
            <span /> WEEK 6 PROTOTYPE
          </div>
          <button
            className="reset"
            onClick={() => {
              if (
                confirm(
                  "Reset all browser-local demo changes and restore the sample programs?",
                )
              ) {
                if (demo)
                  void demoAttachments()
                    .clear()
                    .catch(() => {
                      setStorageWarning(
                        "Demo files could not be cleared from browser storage.",
                      );
                    });
                setStore(initialStore());
                navigate("Dashboard");
                setToast("Sample workspace restored");
              }
            }}
          >
            <RotateCcw size={13} />
            Reset demo data
          </button>
        </div>
      </aside>
      <div className="main-wrap">
        <header className="topbar">
          <div className="breadcrumb">
            <button className="breadcrumb-link" onClick={() => navigate("Dashboard")}>
              Workspace
            </button>
            <ChevronRight size={13} />
            {currentProgram ? (
              <>
                <button
                  className="breadcrumb-link"
                  onClick={() =>
                    navigate(
                      currentProgram.archivedAt
                        ? "Archive History"
                        : "All Projects",
                    )
                  }
                >
                  {currentProgram.archivedAt
                    ? "Archive History"
                    : admin
                      ? "All Projects"
                      : "My Programs"}
                </button>
                <ChevronRight size={13} />
                <span>Program details</span>
              </>
            ) : (
              <span>{page}</span>
            )}
          </div>
          <div className="user-switch">
            <span className="demo-chip">DEMO VIEW</span>
            <span className={`avatar ${user.id}`}>{user.initials}</span>
            <label className="sr-only" htmlFor="demo-user">
              Demo user
            </label>
            <select
              id="demo-user"
              value={userId}
              onChange={(e) => changeUser(e.target.value)}
            >
              {availableUsers
                .filter((u) => u.active)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {u.access}
                  </option>
                ))}
            </select>
          </div>
        </header>
        <main>
          <div className="demo-notice">
            <Info size={15} />
            <span>
              Interactive prototype · Fictional data and sample task rules.
              Changes stay in this browser and do not sync between devices.
            </span>
          </div>
          {storageWarning && (
            <p role="alert" className="storage-warning">
              {storageWarning}
            </p>
          )}
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {currentProgram
                  ? "PROGRAM DETAILS"
                  : page === "Dashboard"
                    ? "YOUR PROGRAMS, IN VIEW"
                    : page === "My Tasks"
                      ? "A LITTLE CLARITY FOR YOUR DAY"
                      : page === "Roles & Permissions"
                        ? "TEAM ACCESS"
                      : "THE BIG PICTURE"}
              </div>
              <h1>
                {currentProgram
                  ? currentProgram.name
                  : page === "Dashboard"
                    ? `Good to see you, ${user.name.split(" ")[0]}.`
                    : page === "My Tasks"
                      ? "My tasks"
                      : page === "Archive History"
                        ? "Archive history"
                      : page === "Roles & Permissions"
                        ? "Roles & permissions"
                      : page === "Team Tasks"
                        ? "Team tasks"
                        : page === "Needs attention"
                          ? "Needs attention"
                          : page === "Templates"
                            ? "Templates"
                            : admin
                              ? "All projects"
                              : "My programs"}
              </h1>
              <p>
                {currentProgram
                  ? `${currentProgram.type} · ${programLocation(currentProgram)} · Day 1: ${dateLabel(currentProgram.start)}`
                  : page === "Dashboard"
                    ? admin
                      ? "Here’s what’s happening across your swim programs."
                      : "Your work, your programs, and the next steps that matter."
                    : page === "My Tasks"
                      ? `Your assigned work across programs. Viewing as ${user.name}.`
                      : page === "Archive History"
                        ? "Completed and archived projects remain available with their full task records."
                      : page === "Roles & Permissions"
                        ? "Manage who can enter the workspace, what work they represent, and which projects they can access."
                      : page === "Needs attention"
                        ? "Overdue and unassigned work across programs."
                        : page === "Team Tasks"
                          ? "Manage tasks across all programs."
                          : page === "Templates"
                            ? "Manage reusable program task plans."
                            : "A shared view of every program, from preparation to follow-up."}
              </p>
            </div>
            {admin &&
              page !== "Archive History" &&
              page !== "Roles & Permissions" &&
              !currentProgram?.archivedAt && (
              <button
                className="primary"
                onClick={() =>
                  currentProgram ? setAddingTask(true) : setCreate(true)
                }
              >
                <Plus size={17} />
                {currentProgram ? "Add task" : "Create program"}
              </button>
            )}
          </div>
          {!currentProgram && page !== "Templates" && page !== "My Tasks" && (
            <LocationControls
              programs={allowedPrograms}
              value={location}
              onChange={(value) => {
                setLocation(value);
                setProjectFilter("all");
              }}
            />
          )}
          {page === "Templates" && admin ? (
            <Templates
              templates={store.templates ?? profiles}
              onDelete={(id) => {
                if (!admin) return;
                setStore((current) =>
                  current ? deleteTemplate(current, id, profiles) : current,
                );
                setToast(
                  "Template deleted. Existing programs kept their tasks.",
                );
              }}
              onSave={(template) => {
                setStore((current) =>
                  current ? saveTemplate(current, template) : current,
                );
                setToast("Template saved");
              }}
            />
          ) : page === "Dashboard" && !selected ? (
            <>
              <div className="home-filter">
                <label htmlFor="home-program">Program</label>
                <select
                  id="home-program"
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                >
                  <option value="all">
                    {admin ? "All programs" : "All my programs"}
                  </option>
                  {locatedPrograms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <span>
                  {admin
                    ? "Team overview"
                    : "Only your assigned work is included in your dashboard."}
                </span>
              </div>
              <section className="stats">
                {[
                  {
                    label: "Needs attention",
                    value: unfinished.filter((t) => overdue(t) || !t.owner)
                      .length,
                    sub: admin
                      ? `${late.length} overdue · ${unfinished.filter((t) => !t.owner).length} unassigned`
                      : `${late.length} overdue tasks assigned to you`,
                    icon: AlertCircle,
                    view: "Needs attention",
                    filter: "Needs attention",
                  },
                  {
                    label: "Due this week",
                    value: unfinished.filter(
                      (t) => t.due >= today() && t.due <= addDays(today(), 7),
                    ).length,
                    sub: "Today through the next 7 days",
                    icon: CalendarDays,
                    view: "Team Tasks",
                    filter: "Due this week",
                  },
                  {
                    label: admin ? "Active programs" : "My active programs",
                    value: locatedPrograms.filter(
                      (p) =>
                        (projectFilter === "all" || p.id === projectFilter) &&
                        progress(scope.filter((t) => t.programId === p.id)) <
                          100,
                    ).length,
                    sub: "View programs with unfinished work",
                    icon: Layers,
                    view: "All Projects",
                    filter: "Active programs",
                  },
                  {
                    label: "Tasks completed",
                    value: homeScope.filter((t) => t.status === "Done").length,
                    sub: `of ${homeScope.length} ${admin ? "total" : "assigned"} tasks`,
                    icon: CheckSquare,
                    view: "Team Tasks",
                    filter: "Done",
                  },
                ].map((s, i) => (
                  <button
                    className="stat"
                    key={s.label}
                    onClick={() => {
                      if (s.filter === "Active programs") {
                        navigate("All Projects");
                        setProjectFilter(projectFilter);
                        setFilter(s.filter);
                      } else openTasks(s.filter);
                    }}
                  >
                    <div>
                      <span>{s.label}</span>
                      <s.icon size={19} className={"stat-icon icon-" + i} />
                    </div>
                    <strong>{s.value.toString().padStart(2, "0")}</strong>
                    <small>{s.sub} →</small>
                  </button>
                ))}
              </section>
              <div className="dashboard-bottom">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Coming up next</h2>
                      <p>
                        {admin
                          ? "Your team’s next steps, in one place."
                          : "Your next steps, across programs."}
                      </p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => navigate("My Tasks")}
                    >
                      My tasks <ArrowRight size={15} />
                    </button>
                  </div>
                  {taskTable(
                    [...unfinished]
                      .sort((a, b) => a.due.localeCompare(b.due))
                      .slice(0, 5),
                  )}
                </section>
                <aside className="panel activity">
                  <div className="panel-heading">
                    <h2>Recent activity</h2>
                    <Clock size={17} />
                  </div>
                  {store.activity
                    .filter((a) => admin || a.text.startsWith(user.name + " "))
                    .slice(0, 5)
                    .map((a) => (
                      <div className="activity-row" key={a.id}>
                        <span className="activity-dot">
                          <Check size={13} />
                        </span>
                        <div>
                          <p>{a.text}</p>
                          <small>
                            {new Date(a.at).toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </small>
                        </div>
                      </div>
                    ))}
                  <div className="activity-tip">
                    <Waves size={24} />
                    <p>Every task moves a program forward.</p>
                    <small>Updates appear here as your team works.</small>
                  </div>
                </aside>
              </div>
              <div className="home-panels">
                <section className="panel reminder-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>
                        Reminders{" "}
                        <span className="count">
                          {myReminders.filter((r) => !r.done).length}
                        </span>
                      </h2>
                      <p>Your personal follow-ups · browser-local</p>
                    </div>
                    <Clock size={18} />
                  </div>
                  <div className="reminder-content">
                    <div className="deadline-links">
                      <button onClick={() => openTasks("Overdue")}>
                        <strong>{late.length}</strong> overdue tasks{" "}
                        <ArrowRight size={14} />
                      </button>
                      <button onClick={() => openTasks("Due this week")}>
                        <strong>
                          {
                            unfinished.filter(
                              (t) =>
                                t.due >= today() &&
                                t.due <= addDays(today(), 7),
                            ).length
                          }
                        </strong>{" "}
                        tasks due in 7 days <ArrowRight size={14} />
                      </button>
                    </div>
                    <form className="reminder-form" onSubmit={saveReminder}>
                      <label>
                        Remind me to
                        <input
                          required
                          maxLength={160}
                          value={reminderTitle}
                          onChange={(e) => setReminderTitle(e.target.value)}
                          placeholder="e.g. Follow up with the pool partner"
                        />
                      </label>
                      <label>
                        On
                        <input
                          required
                          type="date"
                          value={reminderDate}
                          onChange={(e) => setReminderDate(e.target.value)}
                        />
                      </label>
                      <button className="primary">Add reminder</button>
                    </form>
                    <div className="reminder-list">
                      {myReminders.length ? (
                        myReminders.map((r) => (
                          <label
                            key={r.id}
                            className={
                              r.done
                                ? "reminder-item reminder-done"
                                : "reminder-item"
                            }
                          >
                            <input
                              type="checkbox"
                              checked={r.done}
                              onChange={() => completeReminder(r.id)}
                            />
                            <span>
                              {r.title}
                              <small>
                                {dateLabel(r.due)}
                                {!r.done && r.due < today()
                                  ? " · Overdue"
                                  : !r.done && r.due === today()
                                    ? " · Today"
                                    : ""}
                              </small>
                            </span>
                          </label>
                        ))
                      ) : (
                        <p className="muted">
                          Add a follow-up you want to remember. This demo does
                          not send emails or notifications.
                        </p>
                      )}
                    </div>
                  </div>
                </section>
                {admin && (
                  <section className="panel unassigned-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>
                          Unassigned tasks{" "}
                          <span className="count">
                            {
                              homeScope.filter(
                                (t) => !t.owner && t.status !== "Done",
                              ).length
                            }
                          </span>
                        </h2>
                        <p>Give every next step a clear owner.</p>
                      </div>
                      <Users size={18} />
                    </div>
                    <div className="unassigned-list">
                      {homeScope
                        .filter((t) => !t.owner && t.status !== "Done")
                        .slice(0, 4)
                        .map((t) => (
                          <button key={t.id} onClick={() => setEditing(t.id)}>
                            <span>
                              <strong>{t.name}</strong>
                              <small>
                                {
                                  programs.find((p) => p.id === t.programId)
                                    ?.name
                                }{" "}
                                · {dateLabel(t.due)}
                              </small>
                            </span>
                            <span className="assign-link">
                              Assign <ChevronRight size={14} />
                            </span>
                          </button>
                        ))}
                      {!homeScope.some(
                        (t) => !t.owner && t.status !== "Done",
                      ) && (
                        <p className="muted">
                          All unfinished tasks have an owner.
                        </p>
                      )}
                      <button
                        className="text-button"
                        onClick={() => openTasks("Unassigned")}
                      >
                        View all unassigned tasks <ArrowRight size={14} />
                      </button>
                    </div>
                  </section>
                )}
              </div>
              <section className="programs-section">
                <div className="section-heading">
                  <div>
                    <h2>
                      Programs in motion{" "}
                      <span className="count">
                        {
                          locatedPrograms.filter(
                            (p) =>
                              projectFilter === "all" || p.id === projectFilter,
                          ).length
                        }
                      </span>
                    </h2>
                    <p>A small step forward, across every program.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => navigate("All Projects")}
                  >
                    {admin ? "View all projects" : "View my programs"}{" "}
                    <ArrowUpRight size={16} />
                  </button>
                </div>
                {!locatedPrograms.length && (
                  <div className="empty">
                    <h3>No matching programs</h3>
                    <p>Clear the location filters to see more programs.</p>
                  </div>
                )}
                <div className="program-grid">
                  {locatedPrograms
                    .filter(
                      (p) => projectFilter === "all" || p.id === projectFilter,
                    )
                    .slice(0, 3)
                    .map((p) => {
                      const list = scope.filter((t) => t.programId === p.id),
                        pct = progress(list);
                      return (
                        <button
                          className="program-card"
                          key={p.id}
                          onClick={() => openProgram(p.id)}
                        >
                          <div
                            className={`card-art ${p.type === "Swim Safely Series" ? "art-0" : "art-1"}`}
                            style={{ background: programColor(p) }}
                          >
                            <img
                              className="program-photo"
                              src={
                                p.type === "Swim Safely Series"
                                  ? "/brand/program-swim-safely.webp"
                                  : "/brand/program-learn-swim.webp"
                              }
                              alt=""
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                            <span className="program-tag">
                              {p.type === "Swim Safely Series"
                                ? "SWIM SAFELY SERIES"
                                : "LEARN-TO-SWIM"}
                            </span>
                            <span className="card-open">
                              <ArrowUpRight size={18} />
                            </span>
                          </div>
                          <div className="card-body">
                            <h3>{p.name}</h3>
                            <p>
                              <MapPin size={13} />
                              {programLocation(p)}
                              <span>·</span>
                              <CalendarDays size={13} />
                              {dateLabel(p.start)}
                            </p>
                            <div className="progress-label">
                              <span>Task progress</span>
                              <strong>{pct}%</strong>
                            </div>
                            <div className="progress-track">
                              <div style={{ width: `${pct}%` }} />
                            </div>
                            <div className="card-foot">
                              <span>
                                {list.filter((t) => t.status === "Done").length}{" "}
                                of {list.length}{" "}
                                {admin ? "tasks" : "assigned tasks"} complete
                              </span>
                              <span className="avatar-stack">
                                {availableUsers
                                  .filter((u) =>
                                    list.some((t) => t.owner === u.id),
                                  )
                                  .slice(0, 3)
                                  .map((u) => (
                                    <span
                                      className={`avatar ${u.id}`}
                                      key={u.id}
                                    >
                                      {u.initials}
                                    </span>
                                  ))}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </section>
            </>
          ) : page === "Roles & Permissions" && !selected ? (
            <UserManagement
              store={store}
              currentUser={user}
              onChange={(next, message) => saveRecorded(next, message)}
            />
          ) : (page === "All Projects" || page === "Archive History") &&
            !selected ? (
            <section className="panel">
              <div className="toolbar">
                <label className="search">
                  <Search size={16} />
                  <input
                    aria-label="Search projects"
                    placeholder="Find a program or location…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                {page === "All Projects" && (
                  <label>
                    Programs{" "}
                    <select
                      aria-label="Filter programs"
                      value={
                        filter === "Active programs" ? filter : "All programs"
                      }
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option>All programs</option>
                      <option>Active programs</option>
                    </select>
                  </label>
                )}
              </div>
              {!visiblePrograms.length && (
                <div className="empty">
                  <h3>No matching programs</h3>
                  <p>Try clearing location filters or changing your search.</p>
                </div>
              )}
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Program</th>
                      <th>Location</th>
                      <th>Day 1</th>
                      {page === "Archive History" ? (
                        <>
                          <th>Completion at archive</th>
                          <th>Verified on time</th>
                          <th>Archived</th>
                        </>
                      ) : (
                        <>
                          <th>Task progress</th>
                          <th>Next deadline</th>
                        </>
                      )}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePrograms.map((p) => {
                        const list = allTasks.filter((t) => t.programId === p.id),
                          metrics = completionMetrics(list),
                          next = list
                            .filter((t) => t.status !== "Done")
                            .sort((a, b) => a.due.localeCompare(b.due))[0];
                        return (
                          <tr
                            key={p.id}
                            className="project-row"
                            role="button"
                            tabIndex={0}
                            aria-label={`View ${p.name}`}
                            onClick={() => openProgram(p.id)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                openProgram(p.id);
                              }
                            }}
                          >
                            <td>
                              <span className="task-title">{p.name}</span>
                              <small>{p.type}</small>
                              {p.archivedAt && <small>Archived</small>}
                            </td>
                            <td>
                              {p.city}, {p.state}
                            </td>
                            <td>
                              {dateLabel(p.start)}
                            </td>
                            {page === "Archive History" ? (
                              <>
                                <td className="archive-metric">
                                  <strong>{metrics.completion}%</strong>
                                  <small>{metrics.done} / {metrics.total} tasks</small>
                                </td>
                                <td className="archive-metric">
                                  <strong>{metrics.onTimeRate === null ? "—" : `${metrics.onTimeRate}%`}</strong>
                                  <small>{metrics.onTime} / {metrics.known} verified · {metrics.unknown} unavailable</small>
                                </td>
                                <td>{p.archivedAt ? new Date(p.archivedAt).toLocaleDateString() : "—"}</td>
                              </>
                            ) : (
                              <>
                                <td>
                                  <div className="mini-progress">
                                    <div className="progress-track">
                                      <div style={{ width: `${progress(list)}%` }} />
                                    </div>
                                    <span>{progress(list)}%</span>
                                  </div>
                                  <small>{metrics.done} / {metrics.total} complete</small>
                                </td>
                                <td>{next ? dateLabel(next.due) : "All tasks completed"}</td>
                              </>
                            )}
                            <td>
                              <span className="icon-button" aria-hidden="true">
                                <ArrowUpRight size={18} />
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
                {!visiblePrograms.length && (
                  <div className="empty">
                    <Layers />
                    <h3>No projects here</h3>
                    <p>
                      {page === "Archive History"
                        ? "Archived projects will appear here."
                        : "Try another search or filter."}
                    </p>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <>
              {currentProgram && (
                <div className="detail-summary">
                  <span>
                    {currentProgram.templateName ??
                      profiles.find((f) => f.id === currentProgram.profileId)
                        ?.name}
                  </span>
                  {admin && !currentProgram.archivedAt && (
                    <button
                      className="primary"
                      onClick={() => setAddingTask(true)}
                    >
                      <Plus size={16} />
                      Add task
                    </button>
                  )}
                  {admin && !currentProgram.archivedAt && (
                    <div className="template-actions">
                      <button
                        className="secondary"
                        onClick={() => setEditingProgram(currentProgram)}
                      >
                        Edit program
                      </button>
                      <button
                        className="danger"
                        onClick={() => setDeletingProgram(currentProgram)}
                      >
                        Delete program
                      </button>
                    </div>
                  )}
                  {admin && !currentProgram.archivedAt && (
                    <label className="color-control">
                      <span>Card color</span>
                      <select
                        aria-label="Program card color"
                        value={currentProgram.color || ""}
                        onChange={(e) => {
                          const color = e.target.value;
                          setStore((s) =>
                            s
                              ? {
                                  ...s,
                                  programs: s.programs.map((p) =>
                                    p.id === selected
                                      ? { ...p, color: color || undefined }
                                      : p,
                                  ),
                                }
                              : s,
                          );
                        }}
                      >
                        <option value="">Program type default</option>
                        <option value="#dfedf6">Light blue</option>
                        <option value="#e7e7f6">Lavender</option>
                        <option value="#dceee5">Light green</option>
                        <option value="#f5e6d4">Sand</option>
                      </select>
                    </label>
                  )}
                  {admin && !currentProgram.archivedAt && (
                    <button
                      className="text-button archive-project-action"
                      onClick={archiveCurrent}
                    >
                      Archive project
                    </button>
                  )}
                  <strong>
                    {progress(allTasks.filter((t) => t.programId === selected))}%
                    complete
                  </strong>
                </div>
              )}
              {currentProgram && (
                <>
                  <CompletionSummary
                    tasks={allTasks.filter(
                      (task) => task.programId === currentProgram.id,
                    )}
                  />
                  <div className="detail-actions">
                    {currentProgram.archivedAt && (
                      <p>
                        Archived {new Date(currentProgram.archivedAt).toLocaleString()}
                      </p>
                    )}
                    <div className="view-toggle" aria-label="Project detail view">
                      {(["Tasks", "History"] as const).map((view) => (
                        <button
                          key={view}
                          className="secondary"
                          aria-pressed={detailView === view}
                          onClick={() => setDetailView(view)}
                        >
                          {view}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {currentProgram && detailView === "History" ? (
                <ProjectHistory store={store} programId={currentProgram.id} />
              ) : page === "My Tasks" ? (
                <MyTaskFilters
                  tasks={scopedTasks}
                  programs={taskPrograms}
                  value={{ location, program: projectFilter, status: filter, query }}
                  onChange={(next) => {
                    setLocation(next.location);
                    setProjectFilter(next.program);
                    setFilter(next.status);
                    setQuery(next.query);
                  }}
                  onOpen={setEditing}
                  renderList={taskTable}
                />
              ) : (
                <section className="panel">
                  <TaskFilterControls
                    value={taskFilters}
                    onChange={(next) => {
                      setTaskFilters(next);
                      setQuery("");
                      setFilter("All tasks");
                      setProjectFilter("all");
                    }}
                    programs={taskPrograms}
                    admin={admin}
                    count={visibleTasks.length}
                  />
                  {taskTable(visibleTasks)}
                </section>
              )}
            </>
          )}
          <footer>
            <span>
              NO MORE UNDER <span className="muted-dot">/</span> Program
              workspace
            </span>
            <span>
              <a
                href="https://www.nomoreunder.org/swimsafely"
                target="_blank"
                rel="noreferrer"
              >
                Photos: No More Under
              </a>{" "}
              · Illustrative programs
            </span>
          </footer>
        </main>
      </div>
      {editingProgram && admin && (
        <CreateProgram
          program={editingProgram}
          users={availableUsers}
          templates={store.templates ?? profiles}
          onClose={() => setEditingProgram(null)}
          onConfirm={(program) => {
            setStore(
              (current) =>
                current && {
                  ...current,
                  programs: current.programs.map((item) =>
                    item.id === program.id ? program : item,
                  ),
                },
            );
            setEditingProgram(null);
            setToast("Program updated");
          }}
        />
      )}
      {deletingProgram && admin && (
        <DeleteConfirmation
          title={`Delete program “${deletingProgram.name}”?`}
          description={`This removes the program and its ${tasks.filter((task) => task.programId === deletingProgram.id).length} project tasks from this workspace.`}
          action="Delete program"
          onCancel={() => setDeletingProgram(null)}
          onConfirm={() => {
            const id = deletingProgram.id;
            setStore((current) =>
              current ? deleteProgram(current, id) : current,
            );
            setDeletingProgram(null);
            setEditing(null);
            setAddingTask(false);
            navigate("All Projects");
            setToast("Program and its tasks deleted");
          }}
        />
      )}
      {create && admin && (
        <CreateProgram
          templates={store.templates ?? profiles}
          users={availableUsers}
          onClose={() => setCreate(false)}
          onConfirm={(p, generated) => {
            setStore((s) =>
              s
                ? {
                    ...s,
                    programs: [...s.programs, p],
                    tasks: [...s.tasks, ...generated],
                    activity: [
                      {
                        id: crypto.randomUUID(),
                        text: `${user.name} created ${p.name}`,
                        at: new Date().toISOString(),
                        programId: p.id,
                      },
                      ...s.activity,
                    ],
                  }
                : s,
            );
            setCreate(false);
            openProgram(p.id);
            setToast(
              "Program created in this browser. Your task plan is ready.",
            );
          }}
        />
      )}
      {editTask && canAccessProgram(user, editTask.programId) && (admin || editTask.owner === userId) && (
        <TaskDialog
          key={editTask.id}
          signedIn={signedIn}
          demo={demo}
          task={editTask}
          tasks={allTasks}
          program={allPrograms.find((p) => p.id === editTask.programId)!}
          admin={admin}
          users={availableUsers}
          readOnly={Boolean(
            allPrograms.find((p) => p.id === editTask.programId)?.archivedAt
          )}
          error={storageWarning}
          onClose={() => setEditing(null)}
          onSave={updateTask}
          onDelete={deleteTask}
        />
      )}
      {addingTask && admin && currentProgram && (
        <AddTaskDialog
          program={currentProgram}
          users={availableUsers}
          onClose={() => setAddingTask(false)}
          onSave={(task) => {
            setStore((s) => (s ? { ...s, tasks: [...s.tasks, task] } : s));
            setAddingTask(false);
            setToast("Task added");
          }}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
function CreateProgram({
  templates,
  program,
  users,
  onClose,
  onConfirm,
}: {
  users: User[];
  onClose: () => void;
  onConfirm: (p: Program, t: Task[]) => void;
  templates: Profile[];
  program?: Program;
}) {
  const [name, setName] = useState(program?.name ?? ""),
    [type, setType] = useState<ProgramType>(
      program?.type ?? "Swim Safely Series",
    ),
    [city, setCity] = useState(program?.city ?? ""),
    [region, setRegion] = useState(program?.region ?? ""),
    [state, setState] = useState(program?.state ?? ""),
    [start, setStart] = useState(program?.start ?? today()),
    [color, setColor] = useState(program?.color ?? ""),
    [formError, setFormError] = useState(""),
    [profileId, setProfileId] = useState(
      templates.find((item) => item.type === "Swim Safely Series")?.id ?? "",
    ),
    [draft, setDraft] = useState<{ p: Program; t: Task[] } | null>(null);
  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-title"
        className={`modal ${draft ? "wide" : ""}`}
      >
        <div className="modal-header">
          <div>
            <div className="eyebrow">
              {program
                ? "PROGRAM DETAILS"
                : draft
                  ? "STEP 2 OF 2 · REVIEW YOUR PLAN"
                  : "STEP 1 OF 2 · PROGRAM DETAILS"}
            </div>
            <h2 id="create-title">
              {program
                ? "Edit program"
                : draft
                  ? "A head start for your program."
                  : "Let’s set up a program."}
            </h2>
            <p>
              {program
                ? "Update the program details. Existing task deadlines stay as scheduled."
                : draft
                  ? "Adjust owners and deadlines before confirming."
                  : "A few details. A reusable plan. Less manual work."}
            </p>
          </div>
          <button
            autoFocus
            className="icon-button"
            aria-label="Close creation"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        {!draft ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!validProgramStart(start)) {
                setFormError("Enter a valid Day 1 date between 2000 and 2100.");
                return;
              }
              const stateValue = state.trim();
              const fields = {
                name: name.trim(),
                type,
                city: city.trim(),
                state: /^[a-z]{2}$/i.test(stateValue)
                  ? stateValue.toUpperCase()
                  : stateValue,
                region: region.trim() || undefined,
                start,
                color: color || undefined,
              };
              if (program) {
                onConfirm({ ...program, ...fields }, []);
                return;
              }
              const template = templates.find(
                (item) => item.id === profileId && item.type === type,
              );
              if (!template) {
                setFormError("Choose a saved template for this program type.");
                return;
              }
              setFormError("");
              const p: Program = {
                id: crypto.randomUUID(),
                ...fields,
                siteId: crypto.randomUUID(),
                profileId,
                templateName: template.name,
              };
              setDraft({
                p,
                t: generateTasks(p, template, users),
              });
            }}
          >
            <div className="form-body">
              <label>
                Program name
                <input
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Seattle Spring Swim Safely"
                  pattern=".*\S.*"
                />
              </label>
              <label>
                Program type
                <select
                  value={type}
                  onChange={(e) => {
                    const v = e.target.value as ProgramType;
                    setType(v);
                    setProfileId(templates.find((p) => p.type === v)?.id ?? "");
                  }}
                >
                  <option>Swim Safely Series</option>
                  <option>Learn-to-Swim</option>
                </select>
              </label>
              <label>
                Region (optional)
                <input
                  value={region}
                  maxLength={100}
                  onChange={(e) => setRegion(e.target.value)}
                />
              </label>
              <div className="form-row">
                <label>
                  City
                  <input
                    maxLength={100}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Seattle"
                  />
                </label>
                <label>
                  State
                  <input
                    maxLength={100}
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="WA"
                  />
                </label>
              </div>
              <label>
                Day 1 · program start date
                <input
                  required
                  type="date"
                  min="2000-01-01"
                  max="2100-12-31"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
                {!program && (
                  <small>
                    Defaults to today. Choose the actual start date; past
                    template deadlines will be flagged for review.
                  </small>
                )}
              </label>
              {!program && (
                <label>
                  Task template
                  <select
                    value={profileId}
                    onChange={(e) => setProfileId(e.target.value)}
                  >
                    {!profileId && (
                      <option value="">No saved template for this type</option>
                    )}
                    {templates
                      .filter((p) => p.type === type)
                      .map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label>
                Program card color
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                >
                  <option value="">Default for program type</option>
                  <option value="#dfedf6">Light blue</option>
                  <option value="#e7e7f6">Lavender</option>
                  <option value="#dceee5">Light green</option>
                  <option value="#f5e6d4">Sand</option>
                </select>
              </label>
              {formError && <p role="alert">{formError}</p>}
              {!program && (
                <div className="assumption">
                  <Info size={17} />
                  <span>
                    Sample profiles use illustrative tasks and calendar-day
                    offsets from Day 1. NMU’s actual templates still need
                    validation.
                  </span>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="primary">
                {program ? (
                  "Save program"
                ) : (
                  <>
                    Generate task plan <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="review-intro">
              <strong>{draft.p.name}</strong>
              <span>
                {draft.p.city}, {draft.p.state} · Day 1{" "}
                {dateLabel(draft.p.start)} · {draft.t.length} tasks
              </span>
              <p className="past-date-warning">
                {draft.t.filter((t) => t.due < today()).length} task deadlines
                fall before today. Review and adjust them as needed; you can
                still create this program.
              </p>
              <p>
                {draft.t.filter((t) => !t.owner).length} tasks need an owner.
                You can assign them now or after creation.
              </p>
            </div>
            <div className="review-table table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Task / business role</th>
                    <th>Owner</th>
                    <th>Deadline</th>
                    <th>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.t.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <input
                          aria-label={`Task title for ${t.name}`}
                          value={t.name}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              t: draft.t.map((x) =>
                                x.id === t.id
                                  ? { ...x, name: e.target.value }
                                  : x,
                              ),
                            })
                          }
                        />
                        <small>
                          {t.role} · {t.phase}
                        </small>
                      </td>
                      <td>
                        <select
                          aria-label={`Owner for ${t.name}`}
                          value={t.owner}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              t: draft.t.map((x) =>
                                x.id === t.id
                                  ? { ...x, owner: e.target.value }
                                  : x,
                              ),
                            })
                          }
                        >
                          <option value="">Unassigned — select owner</option>
                          {users
                            .filter((u) => u.active)
                            .map((u) => (
                              <option value={u.id} key={u.id}>
                                {u.name}
                                {u.role === t.role ? " · role match" : ""}
                              </option>
                            ))}
                        </select>
                      </td>
                      <td>
                        <input
                          aria-label={`Deadline for ${t.name}`}
                          type="date"
                          required
                          value={t.due}
                          onChange={(e) => {
                            if (e.target.value)
                              setDraft({
                                ...draft,
                                t: draft.t.map((x) =>
                                  x.id === t.id
                                    ? { ...x, due: e.target.value }
                                    : x,
                                ),
                              });
                          }}
                        />
                      </td>
                      <td>
                        <button
                          className="danger"
                          aria-label={`Remove ${t.name}`}
                          onClick={() =>
                            setDraft({ ...draft, t: removeTask(draft.t, t.id) })
                          }
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              className="secondary"
              onClick={() =>
                setDraft({
                  ...draft,
                  t: [
                    ...draft.t,
                    createCustomTask(
                      draft.p.id,
                      { name: "New task", due: draft.p.start },
                      crypto.randomUUID(),
                      users,
                    ),
                  ],
                })
              }
            >
              <Plus size={16} />
              Add task
            </button>
            <div className="modal-footer">
              <button className="secondary" onClick={() => setDraft(null)}>
                Back to details
              </button>
              <button
                className="primary"
                disabled={
                  !draft.t.length ||
                  draft.t.some((t) => !t.name.trim() || !t.due)
                }
                onClick={() => onConfirm(draft.p, draft.t)}
              >
                <Check size={17} />
                Confirm program
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
type TaskChanges = Pick<Task, "status" | "notes" | "resourceUrls"> & {
  details?: Pick<
    Task,
    "name" | "description" | "due" | "owner" | "role" | "phase" | "instructor"
  >;
};

function TaskDialog({
  signedIn,
  demo,
  task,
  tasks,
  program,
  admin,
  users,
  readOnly,
  error: saveError,
  onClose,
  onSave,
  onDelete,
}: {
  signedIn: boolean;
  demo: boolean;
  task: Task;
  tasks: Task[];
  program: Program;
  admin: boolean;
  users: User[];
  readOnly: boolean;
  error?: string;
  onClose: () => void;
  onSave: (id: string, changes: TaskChanges) => void;
  onDelete: (id: string) => void;
}) {
  const [status, setStatus] = useState(task.status),
    [notes, setNotes] = useState(task.notes),
    [owner, setOwner] = useState(task.owner);
  const [name, setName] = useState(task.name);
  const [description, setDescription] = useState(task.description ?? "");
  const [due, setDue] = useState(task.due);
  const [instructor, setInstructor] = useState(task.instructor?.name ?? "");
  const [role, setRole] = useState(task.role);
  const [phase, setPhase] = useState(task.phase);
  const [links, setLinks] = useState((task.resourceUrls ?? []).join("\n"));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-title"
      >
        <div className="modal-header">
          <div>
            <div className="eyebrow">{program.name}</div>
            <h2 id="task-title">{task.name}</h2>
          </div>
          <button
            autoFocus
            className="icon-button"
            aria-label="Close task"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (confirmDelete || readOnly) return;
            if (admin && (!name.trim() || !validProgramStart(due))) {
              setError("Enter a task title and valid deadline.");
              return;
            }
            try {
              const urls = resourceUrls(links);
              onSave(task.id, {
                status,
                notes,
                resourceUrls: urls,
                details: admin
                  ? {
                      name: name.trim(),
                      description: description.trim(),
                      due,
                      owner,
                      role: role.trim(),
                      phase,
                      instructor: instructor.trim()
                        ? { name: instructor.trim() }
                        : undefined,
                    }
                  : undefined,
              });
            } catch (err) {
              setError(
                err instanceof Error ? err.message : "Check the resource URLs.",
              );
            }
          }}
        >
          <div className="form-body">
            <div className="task-facts">
              <span>
                <CalendarDays size={16} />
                {dateLabel(task.due)}
              </span>
              <span>
                <Users size={16} />
                {users.find((u) => u.id === task.owner)?.name || "Unassigned"}
              </span>
            </div>
            <p className="muted">
              {task.role} · {task.phase}
            </p>
            {(error || saveError) && <p role="alert">{error || saveError}</p>}
            {readOnly && (
              <p className="archive-notice">
                This archived task is read-only so its project history stays intact.
              </p>
            )}
            {admin && !readOnly && (
              <label>
                Assigned to
                <select
                  aria-label="Assigned to"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {users
                    .filter((u) => u.active)
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} · {u.role}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {admin && !readOnly ? (
              <>
                <label>
                  Task title
                  <input
                    required
                    maxLength={160}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  What to do
                  <textarea
                    rows={3}
                    maxLength={4000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
                <label>
                  Deadline
                  <input
                    required
                    type="date"
                    value={due}
                    onChange={(e) => setDue(e.target.value)}
                  />
                </label>
                <label>
                  Assigned role
                  <input
                    maxLength={100}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  />
                </label>
                <label>
                  Phase
                  <select
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                  >
                    {["Before program", "During program", "After program"].map(
                      (item) => (
                        <option key={item}>{item}</option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  Instructor name
                  <input
                    maxLength={160}
                    value={instructor}
                    onChange={(e) => setInstructor(e.target.value)}
                  />
                </label>
              </>
            ) : (
              <section className="task-description">
                <h3>What to do</h3>
                <p>
                  {task.description ||
                    "Review the task requirements and record progress in the notes."}
                </p>
                {task.instructor && <p>Instructor: {task.instructor.name}</p>}
              </section>
            )}
            <label>
              Resource links
              <textarea
                readOnly={readOnly}
                rows={3}
                value={links}
                maxLength={12000}
                onChange={(e) => setLinks(e.target.value)}
                placeholder="https://example.com/resource"
              />
              <small>
                Enter one HTTP or HTTPS URL per line. Remove a line to delete
                its link.
              </small>
            </label>
            {!!task.resourceUrls?.length && (
              <ul className="task-resource-list">
                {task.resourceUrls.map((url) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      {url}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {!readOnly && <TaskAttachments taskId={task.id} signedIn={signedIn} demo={demo} />}
            {(error || saveError) && <p role="alert">{error || saveError}</p>}
            <label>
              Status
              <select
                disabled={readOnly}
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
              >
                <option>Not started</option>
                <option>In progress</option>
                <option>Done</option>
              </select>
            </label>
            <label>
              Task notes
              <textarea
                disabled={readOnly}
                aria-label="Task notes"
                rows={5}
                value={notes}
                maxLength={4000}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add progress, questions, decisions, or a handoff note…"
              />
              <small>
                {notes.length}/4000 characters
                {readOnly ? " · Archived record" : " · Editable; saves with Save changes."}
              </small>
            </label>
            <div className="dependencies">
              <h3>Dependencies</h3>
              {task.dependencies.length ? (
                task.dependencies.map((id) => {
                  const d = tasks.find((t) => t.id === id);
                  return d ? (
                    <div key={id}>
                      <span>{d.name}</span>
                      <Badge task={d} />
                    </div>
                  ) : null;
                })
              ) : (
                <p>No prerequisites for this task.</p>
              )}
              <small>
                Dependencies provide context. They do not block updates or
                reschedule work.
              </small>
            </div>
            {task.status === "Done" && (
              <p className="muted">
                Completed by{" "}
                {users.find((u) => u.id === task.completedBy)?.name}{" "}
                {task.completedAt &&
                  `on ${new Date(task.completedAt).toLocaleString()}`}
              </p>
            )}
          </div>
          {confirmDelete ? (
            <div
              className="form-body"
              role="alertdialog"
              aria-labelledby="delete-task-title"
            >
              <h3 id="delete-task-title">Delete {task.name}?</h3>
              <p>
                This removes the task and its prerequisite references from this
                project.
              </p>
              <div className="template-actions">
                <button
                  type="button"
                  className="secondary"
                  autoFocus
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep task
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => onDelete(task.id)}
                >
                  Confirm deletion
                </button>
              </div>
            </div>
          ) : (
            <div className="modal-footer">
              <button type="button" className="secondary" onClick={onClose}>
                Cancel
              </button>
              {!readOnly && <button className="primary" type="submit">Save changes</button>}
              {admin && !readOnly && (
                <button
                  type="button"
                  className="danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete task
                </button>
              )}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}

function AddTaskDialog({
  program,
  users,
  onClose,
  onSave,
}: {
  program: Program;
  users: User[];
  onClose: () => void;
  onSave: (task: Task) => void;
}) {
  const [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [due, setDue] = useState(today()),
    [owner, setOwner] = useState(""),
    [phase, setPhase] = useState("Before program");
  return (
    <div className="overlay">
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-task-title"
      >
        <div className="modal-header">
          <h2 id="add-task-title">Add task · {program.name}</h2>
          <button
            className="icon-button"
            aria-label="Close new task"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !validProgramStart(due)) return;
            onSave(
              createCustomTask(
                program.id,
                { name, description, due, owner, phase },
                crypto.randomUUID(),
                users,
              ),
            );
          }}
        >
          <div className="form-body">
            <label>
              Task title
              <input
                autoFocus
                required
                maxLength={160}
                pattern=".*\S.*"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              What to do
              <textarea
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label>
              Deadline
              <input
                required
                type="date"
                min="2000-01-01"
                max="2100-12-31"
                value={due}
                onChange={(e) => setDue(e.target.value)}
              />
            </label>
            <label>
              Owner
              <select value={owner} onChange={(e) => setOwner(e.target.value)}>
                <option value="">Unassigned</option>
                {users
                  .filter((u) => u.active)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Phase
              <select value={phase} onChange={(e) => setPhase(e.target.value)}>
                {["Before program", "During program", "After program"].map(
                  (p) => (
                    <option key={p}>{p}</option>
                  ),
                )}
              </select>
            </label>
          </div>
          <div className="modal-footer">
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              className="primary"
              disabled={!name.trim() || !validProgramStart(due)}
            >
              Add task
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
