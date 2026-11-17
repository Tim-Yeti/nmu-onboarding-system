"use client";

import { useEffect, useId } from "react";
import type { Program } from "@/lib/model";
import {
  changeLocationFilter,
  locationFields,
  locationOptions,
  type LocationFilters,
} from "@/lib/program-management";

export function LocationControls({
  programs,
  value,
  onChange,
}: {
  programs: Program[];
  value: LocationFilters;
  onChange: (filters: LocationFilters) => void;
}) {
  return (
    <div
      className="toolbar location-controls"
      role="group"
      aria-label="Location filters"
    >
      <LocationFields programs={programs} value={value} onChange={onChange} />
      <button type="button" className="secondary" onClick={() => onChange({})}>
        Clear location filters
      </button>
    </div>
  );
}

export function LocationFields({
  programs,
  value,
  onChange,
}: {
  programs: Program[];
  value: LocationFilters;
  onChange: (filters: LocationFilters) => void;
}) {
  return (
    <>
      {locationFields.map((field) => {
        const label = field[0].toUpperCase() + field.slice(1);
        const options = locationOptions(programs, value, field);
        const selected = value[field];
        return (
          <label key={field}>
            {label}
            <select
              value={selected === undefined ? "all" : "value:" + selected}
              onChange={(event) =>
                onChange(
                  changeLocationFilter(
                    value,
                    field,
                    event.target.value === "all"
                      ? undefined
                      : event.target.value.slice(6),
                  ),
                )
              }
            >
              <option value="all">
                All {field === "city" ? "cities" : field + "s"}
              </option>
              {options.map(([key, name]) => (
                <option key={key} value={"value:" + key}>
                  {name}
                </option>
              ))}
              {selected !== undefined &&
                !options.some(([key]) => key === selected) && (
                  <option value={"value:" + selected}>
                    {selected || "Unspecified"} (no programs)
                  </option>
                )}
            </select>
          </label>
        );
      })}
    </>
  );
}

export function DeleteConfirmation({
  title,
  description,
  action,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  action: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    function close(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onCancel]);
  return (
    <div className="overlay">
      <section
        className="modal member2-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
        </div>
        <div className="form-body">
          <p id={descriptionId}>{description}</p>
        </div>
        <div className="modal-footer">
          <button autoFocus className="secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="danger" onClick={onConfirm}>
            {action}
          </button>
        </div>
      </section>
    </div>
  );
}
