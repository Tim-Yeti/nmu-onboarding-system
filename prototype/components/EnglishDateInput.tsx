"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { today } from "@/lib/model";
import { dateLabel, isDate, monthCells, monthShift } from "@/lib/task-filters";
import { formatEnglishDate, parseEnglishDate } from "@/lib/english-date";

export default function EnglishDateInput({
  label,
  value,
  onChange,
  required = false,
  min,
  max,
}: {
  label: string;
  value: string;
  onChange: (date: string) => void;
  required?: boolean;
  min?: string;
  max?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const calendarToggle = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState(() => formatEnglishDate(value));
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() =>
    (isDate(value) ? value : today()).slice(0, 7),
  );
  const [touched, setTouched] = useState(false);
  const parsed = parseEnglishDate(text);
  const invalid =
    parsed === null ||
    Boolean(parsed && ((min && parsed < min) || (max && parsed > max)));
  const error = invalid
    ? `Enter a valid date in MM/DD/YYYY format${min && max ? ` between ${formatEnglishDate(min)} and ${formatEnglishDate(max)}` : ""}.`
    : "";
  useEffect(() => {
    setText(formatEnglishDate(value));
    setTouched(false);
  }, [value]);
  useEffect(() => {
    input.current?.setCustomValidity(error);
  }, [error]);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function choose(date: string) {
    setText(formatEnglishDate(date));
    setTouched(false);
    onChange(date);
    setOpen(false);
    calendarToggle.current?.focus();
  }

  return (
    <div
      ref={container}
      className={`member2-date-field ${open ? "date-picker-open" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          calendarToggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="member2-date-control">
        <input
          id={id}
          ref={input}
          type="text"
          inputMode="numeric"
          placeholder="MM/DD/YYYY"
          maxLength={10}
          required={required}
          value={text}
          aria-invalid={invalid || undefined}
          aria-describedby={error && touched ? id + "-error" : id + "-format"}
          onInvalid={() => setTouched(true)}
          onBlur={() => {
            setTouched(true);
            if (parsed !== null && !invalid) setText(formatEnglishDate(parsed));
          }}
          onChange={(event) => {
            const raw = event.target.value;
            setText(raw);
            const date = parseEnglishDate(raw);
            if (
              date !== null &&
              !(date && ((min && date < min) || (max && date > max)))
            ) {
              onChange(date);
              setTouched(false);
            }
          }}
        />
        <span id={id + "-format"} className="sr-only">
          MM/DD/YYYY
        </span>
        <button
          ref={calendarToggle}
          type="button"
          className="secondary"
          aria-label={`Open calendar for ${label}`}
          aria-expanded={open}
          aria-controls={id + "-calendar"}
          onClick={() => {
            if (!open) setMonth((isDate(value) ? value : today()).slice(0, 7));
            setOpen((shown) => !shown);
          }}
        >
          <CalendarDays size={18} aria-hidden="true" />
        </button>
      </div>
      {error && touched && (
        <p id={id + "-error"} role="alert" className="filter-error">
          {error}
        </p>
      )}
      {open && (
        <div
          id={id + "-calendar"}
          className="member2-date-picker"
          role="group"
          aria-label={`Calendar for ${label}`}
        >
          <div className="member2-date-heading">
            <button
              type="button"
              className="secondary"
              aria-label={`Previous month for ${label}`}
              disabled={month === "0001-01"}
              onClick={() => setMonth(monthShift(month, -1))}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <strong aria-live="polite">
              {new Date(month + "-01T12:00:00Z").toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </strong>
            <button
              type="button"
              className="secondary"
              aria-label={`Next month for ${label}`}
              disabled={month === "9999-12"}
              onClick={() => setMonth(monthShift(month, 1))}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="member2-date-days">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <span key={day} aria-hidden="true">
                {day}
              </span>
            ))}
            {monthCells(month).map((date) => (
              <button
                key={date}
                type="button"
                className={date.startsWith(month) ? "" : "outside"}
                aria-label={dateLabel(date)}
                aria-pressed={date === value}
                disabled={Boolean((min && date < min) || (max && date > max))}
                onClick={() => choose(date)}
              >
                {Number(date.slice(8, 10))}
              </button>
            ))}
          </div>
          {!required && (
            <button
              type="button"
              className="secondary"
              onClick={() => choose("")}
            >
              Clear date
            </button>
          )}
        </div>
      )}
    </div>
  );
}
