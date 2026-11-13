"use client";
import {
  monthCells,
  monthShift,
  isDate,
  dateLabel,
  type CalendarEntry,
} from "../lib/task-filters";
import { today } from "../lib/model";
export default function MonthCalendar({
  entries,
  month,
  onMonth,
  onOpen,
}: {
  entries: CalendarEntry[];
  month: string;
  onMonth: (m: string) => void;
  onOpen: (id: string) => void;
}) {
  const byDate = new Map<string, CalendarEntry[]>();
  for (const e of entries)
    if (isDate(e.date)) byDate.set(e.date, [...(byDate.get(e.date) || []), e]);
  const undated = entries.filter((e) => !isDate(e.date));
  const inMonth = entries.filter(
    (e) => isDate(e.date) && e.date.startsWith(month),
  );
  const entry = (e: CalendarEntry) => (
    <button
      className="calendar-entry"
      style={{ backgroundColor: e.background, borderLeftColor: e.accent }}
      key={e.id}
      onClick={() => onOpen(e.id)}
    >
      <strong>{e.title}</strong>
      <small>{e.detail}</small>
    </button>
  );
  return (
    <section aria-label={`tasks calendar`} className="calendar">
      <div className="calendar-heading">
        <h2 aria-live="polite">
          {new Date(month + "-01T12:00:00Z").toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </h2>
        <div className="view-toggle">
          <button
            className="secondary"
            aria-label="Previous month"
            onClick={() => onMonth(monthShift(month, -1))}
          >
            ←
          </button>
          <button
            className="secondary"
            onClick={() => onMonth(today().slice(0, 7))}
          >
            Today
          </button>
          <button
            className="secondary"
            aria-label="Next month"
            onClick={() => onMonth(monthShift(month, 1))}
          >
            →
          </button>
        </div>
      </div>
      <p className="calendar-count">
        {inMonth.length} tasks this month · {entries.length} matching overall.
        Month navigation does not change filters.
      </p>
      {!inMonth.length && (
        <p className="calendar-empty">
          No matching tasks this month. Try another month or adjust filters.
        </p>
      )}
      <div className="calendar-scroll">
        <div className="calendar-grid">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div className="weekday" key={d}>
              {d}
            </div>
          ))}
          {monthCells(month).map((date) => (
            <section
              key={date}
              aria-label={dateLabel(date)}
              className={`calendar-day ${date.startsWith(month) ? "" : "outside"} ${date === today() ? "today" : ""}`}
            >
              <time dateTime={date}>{Number(date.slice(8))}</time>
              {date.startsWith(month) && (byDate.get(date) || []).map(entry)}
            </section>
          ))}
        </div>
      </div>
      {undated.length > 0 && (
        <section className="undated">
          <h3>No deadline ({undated.length})</h3>
          {undated.map(entry)}
        </section>
      )}
    </section>
  );
}
