"use client";

import { useState, type ReactNode } from "react";
import {
  changeState,
  emptyFilters,
  locationOptions,
  rangeError,
  type TaskFilters as Filters,
} from "../lib/workspace";
import type { Program } from "../lib/model";

type Props = {
  value: Filters;
  onChange: (filters: Filters) => void;
  programs: Program[];
  admin: boolean;
  count: number;
  actions?: ReactNode;
};

export default function TaskFilters({ value, onChange, programs, admin, count, actions }: Props) {
  const [open, setOpen] = useState(false);
  const options = locationOptions(programs, value.state);
  const set = (key: keyof Filters, next: string) => onChange({ ...value, [key]: next });
  const program = programs.find((item) => item.id === value.program);
  const chips = [
    value.state && { key: "state", label: `State: ${value.state}` },
    value.city && { key: "city", label: `City: ${value.city}` },
    value.program !== "all" && { key: "program", label: `Program: ${program?.name || value.program}` },
    value.from && { key: "from", label: `From: ${value.from}` },
    value.to && { key: "to", label: `Through: ${value.to}` },
    value.status !== "All tasks" && { key: "status", label: `Status: ${value.status}` },
    value.sort !== "deadline" && { key: "sort", label: value.sort === "state" ? "Sort: State" : "Sort: City" },
  ].filter(Boolean) as { key: keyof Filters; label: string }[];
  const hasFilters = chips.length > 0 || Boolean(value.query);

  function remove(key: keyof Filters) {
    if (key === "state") return onChange(changeState(value, "", programs));
    const reset = key === "program" ? "all" : key === "status" ? "All tasks" : key === "sort" ? "deadline" : "";
    set(key, reset);
  }

  return (
    <div className="task-filters">
      <div className="filter-bar">
        <label className="filter-search">
          <span className="sr-only">Search tasks</span>
          <input aria-label="Search tasks" placeholder="Search tasks, programs or roles…" value={value.query} onChange={(event) => set("query", event.target.value)} />
        </label>
        <button className="secondary filter-trigger" type="button" aria-expanded={open} aria-controls="task-filter-panel" onClick={() => setOpen((shown) => !shown)}>
          Filters{chips.length ? ` (${chips.length})` : ""}
        </button>
        {actions}
      </div>

      {chips.length > 0 && (
        <div className="filter-chips" aria-label="Active filters">
          {chips.map((chip) => (
            <button key={chip.key} type="button" onClick={() => remove(chip.key)}>
              {chip.label} <span aria-hidden="true">×</span>
              <span className="sr-only">Remove {chip.label}</span>
            </button>
          ))}
          <button className="clear-chip" type="button" onClick={() => onChange({ ...emptyFilters })}>Clear all</button>
        </div>
      )}

      {open && (
        <div className="filter-panel" id="task-filter-panel">
          <label>State<select value={value.state} onChange={(event) => onChange(changeState(value, event.target.value, programs))}><option value="">All states</option>{options.states.map((state) => <option key={state}>{state}</option>)}</select></label>
          <label>City<select value={value.city} onChange={(event) => set("city", event.target.value)}><option value="">All cities</option>{options.cities.map((city) => <option key={city}>{city}</option>)}</select></label>
          <label>Program<select value={value.program} onChange={(event) => set("program", event.target.value)}><option value="all">All programs</option>{programs.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.city || "Unknown city"}, {item.state || "Unknown state"}</option>)}</select></label>
          <label>Status<select value={value.status} onChange={(event) => set("status", event.target.value)}>{["All tasks", "Not started", "In progress", "Done", "Overdue", "Due this week", ...(admin ? ["Unassigned", "Needs attention"] : [])].map((status) => <option key={status}>{status}</option>)}</select></label>
          <label>Deadline from<input type="date" value={value.from} onChange={(event) => set("from", event.target.value)} /></label>
          <label>Deadline through<input type="date" value={value.to} onChange={(event) => set("to", event.target.value)} /></label>
          <label>Sort by<select value={value.sort} onChange={(event) => set("sort", event.target.value)}><option value="deadline">Deadline</option><option value="state">State, then city</option><option value="city">City, then state</option></select></label>
          <div className="filter-panel-actions">
            <button className="secondary" type="button" disabled={!hasFilters} onClick={() => onChange({ ...emptyFilters })}>Clear filters</button>
          </div>
        </div>
      )}

      {rangeError(value) && <p role="alert" className="filter-error">{rangeError(value)}</p>}
      <div className="filter-summary">
        <span role="status">{count} matching tasks</span>
      </div>
    </div>
  );
}
