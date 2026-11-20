"use client";

import { useId, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import MonthCalendar from "@/components/MonthCalendar";
import EnglishDateInput from "@/components/EnglishDateInput";
import {
  emptyFilters,
  filterTasks,
  rangeError,
  taskEntries,
  type TaskFilters,
} from "@/lib/task-filters";
import { matchesLocation } from "@/lib/program-management";
import { today, type Program, type Task } from "@/lib/model";
import { LocationFields } from "./program-controls";

type SharedFilters = Pick<
  TaskFilters,
  "location" | "program" | "status" | "query"
>;

export default function MyTaskFilters({
  tasks,
  programs,
  value,
  onChange,
  onOpen,
  renderList,
}: {
  tasks: Task[];
  programs: Program[];
  value: SharedFilters;
  onChange: (filters: SharedFilters) => void;
  onOpen: (id: string) => void;
  renderList: (tasks: Task[]) => ReactNode;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [dateReset, setDateReset] = useState(0);
  const [view, setView] = useState<"List" | "Calendar">("List");
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [dateAndSort, setDateAndSort] = useState({
    from: "",
    to: "",
    sort: emptyFilters.sort,
  });
  const filters = { ...value, ...dateAndSort };
  const visibleTasks = filterTasks(tasks, programs, filters);
  const eligiblePrograms = programs.filter((program) =>
    matchesLocation(program, value.location),
  );
  const error = rangeError(filters);

  return (
    <>
      <div className="my-task-filters">
        <div className="filter-bar">
          <label className="search filter-search">
            <Search size={16} />
            <input
              aria-label="Search tasks"
              placeholder="Search tasks or programs…"
              value={value.query}
              onChange={(event) =>
                onChange({ ...value, query: event.target.value })
              }
            />
          </label>
          <button
            type="button"
            className="secondary"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((shown) => !shown)}
          >
            Filters
          </button>
          <div className="view-toggle compact" aria-label="Task view">
            {(["List", "Calendar"] as const).map((mode) => (
              <button
                type="button"
                className="secondary"
                key={mode}
                aria-pressed={view === mode}
                onClick={() => setView(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-panel" id={panelId} hidden={!open}>
          <LocationFields
            programs={programs}
            value={value.location}
            onChange={(location) =>
              onChange({
                ...value,
                location,
                program: programs.some(
                  (item) =>
                    item.id === value.program &&
                    matchesLocation(item, location),
                )
                  ? value.program
                  : "all",
              })
            }
          />
          <label>
            Program
            <select
              value={value.program}
              onChange={(event) =>
                onChange({ ...value, program: event.target.value })
              }
            >
              <option value="all">All programs</option>
              {eligiblePrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
              {value.program !== "all" &&
                !eligiblePrograms.some(
                  (program) => program.id === value.program,
                ) && (
                  <option value={value.program}>
                    {programs.find((program) => program.id === value.program)
                      ?.name ?? "Selected program"}{" "}
                    (no matches)
                  </option>
                )}
            </select>
          </label>
          <label>
            Status
            <select
              value={value.status}
              onChange={(event) =>
                onChange({ ...value, status: event.target.value })
              }
            >
              {[
                "All tasks",
                "Not started",
                "In progress",
                "Done",
                "Overdue",
                "Due this week",
                "Needs attention",
              ].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <EnglishDateInput
            key={`from-${dateReset}`}
            label="Deadline from"
            value={filters.from}
            onChange={(from) => setDateAndSort({ ...dateAndSort, from })}
          />
          <EnglishDateInput
            key={`through-${dateReset}`}
            label="Deadline through"
            value={filters.to}
            onChange={(to) => setDateAndSort({ ...dateAndSort, to })}
          />
          <label>
            Sort by
            <select
              value={filters.sort}
              onChange={(event) =>
                setDateAndSort({ ...dateAndSort, sort: event.target.value })
              }
            >
              <option value="urgency">Urgency (unfinished first)</option>
              <option value="status">Status (in progress first)</option>
              <option value="deadline">Deadline</option>
              <option value="state">State, then city</option>
              <option value="city">City, then state</option>
            </select>
          </label>
          <div className="filter-panel-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                onChange(emptyFilters);
                setDateReset((current) => current + 1);
                setDateAndSort({
                  from: emptyFilters.from,
                  to: emptyFilters.to,
                  sort: emptyFilters.sort,
                });
              }}
            >
              Clear filters
            </button>
          </div>
        </div>
        {error && (
          <p className="filter-error" role="alert">
            {error}
          </p>
        )}
        <p className="filter-summary" role="status">
          {visibleTasks.length} matching tasks
        </p>
      </div>
      {view === "List" ? (
        <section className="panel task-list-panel" aria-label="My Tasks list">{renderList(visibleTasks)}</section>
      ) : (
        <MonthCalendar
          entries={taskEntries(visibleTasks, programs)}
          month={month}
          onMonth={setMonth}
          onOpen={onOpen}
            kind="tasks"
        />
      )}
    </>
  );
}
