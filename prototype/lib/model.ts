export type Status = "Not started" | "In progress" | "Done";
export type ProgramType = "Swim Safely Series" | "Learn-to-Swim";
export type AccessLevel = "Admin" | "Staff" | "External Partner";
export type OrganizationType = "NMU" | "External";
export type User = {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: string;
  access: AccessLevel;
  organizationType: OrganizationType;
  organizationName: string;
  projectAccess: "all" | string[];
  active: boolean;
};
export type Step = {
  id: string;
  name: string;
  description?: string;
  role: string;
  roleType?: "NMU" | "External";
  offset: number;
  phase: string;
  prerequisite?: string;
};
export type Profile = {
  id: string;
  name: string;
  type: ProgramType;
  steps: Step[];
};
export type Program = {
  id: string;
  name: string;
  type: ProgramType;
  city: string;
  state: string;
  region?: string;
  start: string;
  siteId: string;
  profileId: string;
  templateName?: string;
  color?: string;
  archivedAt?: string;
  archivedBy?: string;
};
export type Task = {
  id: string;
  programId: string;
  stepId: string;
  name: string;
  description?: string;
  role: string;
  roleType?: "NMU" | "External";
  owner: string;
  due: string;
  status: Status;
  notes: string;
  phase: string;
  dependencies: string[];
  completedBy?: string;
  completedAt?: string;
  instructor?: { name: string };
  resourceUrls?: string[];
  completedOn?: string;
  completedDeadline?: string;
};
export type Activity = {
  id: string;
  text: string;
  at: string;
  programId: string;
};
export type Reminder = {
  id: string;
  owner: string;
  title: string;
  due: string;
  done: boolean;
};
export type HistoryEvent = {id:string;programId:string;taskId?:string;taskName?:string;actorId:string;actorName:string;at:string;action:"task"|"archive";changes:{field:string;before:string;after:string}[]};
export type Store = {
  history?: HistoryEvent[];
  reminders?: Reminder[];
  templates?: Profile[];
  users?: User[];
  customRoles?: string[];
  version: 1;
  programs: Program[];
  tasks: Task[];
  activity: Activity[];
};
export const nmuRoles = [
  "Executive Director",
  "Program Manager",
  "Program Assistant",
  "Operations Director",
  "Grant Writer",
  "Marketing Director",
] as const;
export const users: User[] = [
  {
    id: "alex",
    name: "Alex Morgan",
    initials: "AM",
    email: "alex.morgan@example.org",
    role: "Program Manager",
    access: "Admin",
    organizationType: "NMU",
    organizationName: "NMU",
    projectAccess: "all",
    active: true,
  },
  {
    id: "jamie",
    name: "Jamie Chen",
    initials: "JC",
    email: "jamie.chen@example.org",
    role: "Program Assistant",
    access: "Staff",
    organizationType: "NMU",
    organizationName: "NMU",
    projectAccess: "all",
    active: true,
  },
  {
    id: "sam",
    name: "Sam Rivera",
    initials: "SR",
    email: "sam.rivera@example.org",
    role: "Marketing Director",
    access: "Staff",
    organizationType: "NMU",
    organizationName: "NMU",
    projectAccess: "all",
    active: true,
  },
  {
    id: "robin",
    name: "Robin Ellis",
    initials: "RE",
    email: "robin.ellis@example.org",
    role: "Operations Director",
    access: "Staff",
    organizationType: "NMU",
    organizationName: "NMU",
    projectAccess: "all",
    active: true,
  },
  {
    id: "taylor",
    name: "Taylor Brooks",
    initials: "TB",
    email: "taylor.brooks@example.org",
    role: "Program Assistant",
    access: "Staff",
    organizationType: "NMU",
    organizationName: "NMU",
    projectAccess: "all",
    active: true,
  },
  {
    id: "casey",
    name: "Casey Park",
    initials: "CP",
    email: "casey.park@example.org",
    role: "Grant Writer",
    access: "Staff",
    organizationType: "NMU",
    organizationName: "NMU",
    projectAccess: "all",
    active: false,
  },
  {
    id: "jordan",
    name: "Jordan Lee",
    initials: "JL",
    email: "jordan.lee@example.org",
    role: "Community Partner",
    access: "External Partner",
    organizationType: "External",
    organizationName: "Seattle Aquatics Coalition",
    projectAccess: ["p1"],
    active: true,
  },
];
const steps: Step[] = [
  {
    id: "scope",
    name: "Confirm program scope with partner",
    role: "Program Manager",
    offset: -42,
    phase: "Before program",
  },
  {
    id: "venue",
    name: "Confirm pool availability",
    role: "Operations Director",
    offset: -35,
    phase: "Before program",
    prerequisite: "scope",
  },
  {
    id: "team",
    name: "Coordinate instructor team",
    role: "Program Manager",
    offset: -28,
    phase: "Before program",
    prerequisite: "venue",
  },
  {
    id: "registration",
    name: "Prepare registration information",
    role: "Program Assistant",
    offset: -21,
    phase: "Before program",
  },
  {
    id: "outreach",
    name: "Share family outreach materials",
    role: "Marketing Director",
    offset: -14,
    phase: "Before program",
    prerequisite: "registration",
  },
  {
    id: "supplies",
    name: "Review equipment and supplies",
    role: "Operations Director",
    offset: -7,
    phase: "Before program",
  },
  {
    id: "brief",
    name: "Send staff program briefing",
    role: "Program Manager",
    offset: -2,
    phase: "Before program",
    prerequisite: "team",
  },
  {
    id: "attendance",
    name: "Record first-day attendance",
    role: "Program Assistant",
    offset: 0,
    phase: "During program",
  },
  {
    id: "feedback",
    name: "Collect partner feedback",
    role: "Program Manager",
    offset: 14,
    phase: "After program",
  },
  {
    id: "report",
    name: "Prepare program impact summary",
    role: "Development Director",
    offset: 21,
    phase: "After program",
    prerequisite: "feedback",
  },
];
export const taskDescriptions: Record<string, string> = {
  scope:
    "Meet with the partner to agree on the program goals, intended participants, responsibilities, and key dates. Record decisions and unresolved questions in the task notes.",
  venue:
    "Confirm the pool location, available dates and times, capacity, and site contact. Record access arrangements and any outstanding facility requirements in the notes.",
  team: "Confirm instructor availability and responsibilities with the program lead. Record coverage gaps and follow-up actions before marking this task done.",
  registration:
    "Prepare the participant registration instructions and review required information with the program manager. Note where the approved registration material can be found.",
  outreach:
    "Review the approved program information, audience, and distribution channels. Share the materials and record the channels used and any follow-up needed.",
  supplies:
    "Check the equipment and supplies needed for the session. Record missing items, who will provide them, and when they will be ready.",
  brief:
    "Send the team the confirmed schedule, responsibilities, site details, and contact information. Record remaining questions or changes in the notes.",
  attendance:
    "Record first-day attendance using the agreed process. Note missing information and follow-up actions without entering sensitive participant information in this demo.",
  feedback:
    "Ask the partner for feedback on program delivery and coordination. Summarize what worked, issues raised, and suggested improvements in the notes.",
  report:
    "Prepare a summary of program outcomes and feedback for review. Record the review owner, outstanding information, and a link to the draft if available.",
};
export const profiles: Profile[] = [
  {
    id: "college",
    name: "NonYMCA · sample tasks",
    type: "Swim Safely Series",
    steps,
  },
  {
    id: "community",
    name: "Community pool · sample profile",
    type: "Swim Safely Series",
    steps: steps.map((s) =>
      s.id === "team"
        ? { ...s, name: "Coordinate community instructor team", offset: -30 }
        : s,
    ),
  },
  {
    id: "ymca",
    name: "YMCA partner · sample profile",
    type: "Learn-to-Swim",
    steps: steps.map((s) =>
      s.id === "venue"
        ? { ...s, name: "Confirm YMCA pool schedule", offset: -28 }
        : s,
    ),
  },
];
export function addDays(date: string, offset: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function progress(tasks: Task[]) {
  return tasks.length
    ? Math.round(
        (tasks.filter((t) => t.status === "Done").length / tasks.length) * 100,
      )
    : 0;
}
export function overdue(t: Task, date = today()) {
  return t.status !== "Done" && Boolean(t.due) && t.due < date;
}
export function taskUrgency(task: Task, date = today()) {
  return task.status === "Done" ? 2 : overdue(task, date) ? 0 : 1;
}
export function generateTasks(
  p: Program,
  profile: Profile,
  availableUsers: User[] = users,
): Task[] {
  return profile.steps.map((s) => {
    const matches = s.roleType === "External"
      ? []
      : availableUsers.filter((u) => u.active && u.organizationType === "NMU" && u.role === s.role);
    return {
      id: `${p.id}-${s.id}`,
      programId: p.id,
      stepId: s.id,
      name: s.name,
      description: s.description ?? taskDescriptions[s.id],
      role: s.role,
      roleType: s.roleType,
      owner: matches.length === 1 ? matches[0].id : "",
      due: addDays(p.start, s.offset),
      status: "Not started",
      notes: "",
      phase: s.phase,
      dependencies: s.prerequisite ? [`${p.id}-${s.prerequisite}`] : [],
    };
  });
}
export function initialStore(): Store {
  const day = today();
  const programs: Program[] = [
    {
      id: "p1",
      name: "Seattle Swim Safely",
      type: "Swim Safely Series",
      city: "Seattle",
      state: "WA",
      start: addDays(day, 21),
      siteId: "site-seattle",
      profileId: "college",
    },
    {
      id: "p2",
      name: "Tacoma Learn-to-Swim",
      type: "Learn-to-Swim",
      city: "Tacoma",
      state: "WA",
      start: addDays(day, 7),
      siteId: "site-tacoma",
      profileId: "ymca",
    },
    {
      id: "p3",
      name: "Portland Swim Safely",
      type: "Swim Safely Series",
      city: "Portland",
      state: "OR",
      start: addDays(day, 42),
      siteId: "site-portland",
      profileId: "community",
    },
    {
      id: "p4",
      name: "Bellevue Learn-to-Swim",
      type: "Learn-to-Swim",
      city: "Bellevue",
      state: "WA",
      start: addDays(day, -14),
      siteId: "site-bellevue",
      profileId: "ymca",
    },
  ];
  const tasks = programs.flatMap((p, i) =>
    generateTasks(
      p,
      profiles.find((f) => f.id === p.profileId)!,
    ).map((t, j) => {
      const done = j < [3, 4, 1, 8][i];
      return {
        ...t,
        owner:
          t.role === "Program Assistant"
            ? j % 2
              ? "jamie"
              : "taylor"
            : t.owner,
        status: done
          ? ("Done" as Status)
          : j === 4
            ? ("In progress" as Status)
            : ("Not started" as Status),
        completedBy: undefined,
        completedAt: undefined,
      };
    }),
  );
  return {
    version: 1,
    templates: profiles.map((profile) => ({
      ...profile,
      steps: profile.steps.map((step) => ({ ...step })),
    })),
    users: users.map((user) => ({
      ...user,
      projectAccess:
        user.projectAccess === "all" ? "all" : [...user.projectAccess],
    })),
    customRoles: ["Community Partner"],
    programs,
    tasks,
    history: [],
    activity: [
      {
        id: "seed",
        text: "Demo workspace is ready to explore",
        at: new Date().toISOString(),
        programId: "p1",
      },
    ],
  };
}

export function validProgramStart(start: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    start < "2000-01-01" ||
    start > "2100-12-31"
  )
    return false;
  const d = new Date(start + "T12:00:00Z");
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === start;
}
export const programColors = [
  { name: "Light blue", value: "#dfedf6", accent: "#346b8d" },
  { name: "Lavender", value: "#e7e7f6", accent: "#625d91" },
  { name: "Light green", value: "#dceee5", accent: "#32765d" },
  { name: "Sand", value: "#f5e6d4", accent: "#9b6331" },
  { name: "Rose", value: "#f7e5eb", accent: "#a24f72" },
  { name: "Peach", value: "#f9e6dc", accent: "#a9643f" },
  { name: "Mint", value: "#def2ec", accent: "#2e796c" },
  { name: "Periwinkle", value: "#e3eafa", accent: "#4d66a4" },
  { name: "Lemon", value: "#f4eed4", accent: "#8b7434" },
  { name: "Lilac", value: "#efe3f2", accent: "#865895" },
  { name: "Seafoam", value: "#e2f0f1", accent: "#3e7d85" },
  { name: "Coral", value: "#f7e7df", accent: "#a25c54" },
] as const;

function defaultProgramColor(programId: string) {
  let hash = 0;
  for (const character of programId)
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return programColors[hash % programColors.length];
}

export function programColor(program: Program) {
  return program.color || defaultProgramColor(program.id).value;
}

export function programAccent(program: Program) {
  return programColors.find((color) => color.value === programColor(program))?.accent
    || defaultProgramColor(program.id).accent;
}

export function createCustomTask(
  programId: string,
  input: {
    name: string;
    due: string;
    description?: string;
    owner?: string;
    phase?: string;
  },
  id: string,
  availableUsers: User[] = users,
): Task {
  if (!input.name.trim() || !validProgramStart(input.due))
    throw new Error("A task needs a title and valid deadline.");
  if (
    input.owner &&
    !availableUsers.some((u) => u.id === input.owner && u.active)
  )
    throw new Error("Choose an active owner.");
  return {
    id,
    programId,
    stepId: `custom-${id}`,
    name: input.name.trim(),
    description:
      input.description?.trim() ||
      "Review the requirements and record progress in the notes.",
    due: input.due,
    owner: input.owner || "",
    phase: input.phase || "Before program",
    role:
      availableUsers.find((u) => u.id === input.owner)?.role || "Custom task",
    status: "Not started",
    notes: "",
    dependencies: [],
  };
}
export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks
    .filter((t) => t.id !== id)
    .map((t) => ({
      ...t,
      dependencies: t.dependencies.filter((d) => d !== id),
    }));
}
