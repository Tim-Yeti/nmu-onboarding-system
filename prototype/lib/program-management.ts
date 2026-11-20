import type { Program, Profile, Store } from "./model";

export const locationFields = ["region", "state", "city"] as const;
export type LocationField = (typeof locationFields)[number];
export type LocationFilters = Partial<Record<LocationField, string>>;
const key = (value?: string) => value?.trim().toLowerCase() || "";

function locationValue(program: Program, field: LocationField) {
  if (field === "region" && !program.region?.trim() &&
      ["WA", "OR"].includes(program.state.trim().toUpperCase())) {
    return "Pacific Northwest";
  }
  return program[field];
}

export function matchesLocation(program: Program, filters: LocationFilters) {
  return locationFields.every(
    (field) =>
      filters[field] === undefined || key(locationValue(program, field)) === filters[field],
  );
}

export function locationOptions(
  programs: Program[],
  filters: LocationFilters,
  field: LocationField,
) {
  const upstream = Object.fromEntries(
    locationFields
      .slice(0, locationFields.indexOf(field))
      .map((parent) => [parent, filters[parent]]),
  );
  const choices = new Map<string, string>();
  for (const program of programs) {
    if (!matchesLocation(program, upstream)) continue;
    const value = locationValue(program, field);
    choices.set(key(value), value?.trim() || "Unspecified");
  }
  return [...choices].sort((a, b) => a[1].localeCompare(b[1]));
}

export function changeLocationFilter(
  filters: LocationFilters,
  field: LocationField,
  value?: string,
) {
  return {
    ...Object.fromEntries(
      locationFields
        .slice(0, locationFields.indexOf(field))
        .map((parent) => [parent, filters[parent]]),
    ),
    [field]: value,
  };
}

export function programLocation(program: Program) {
  return (
    [program.city, program.state, program.region]
      .filter((value) => value?.trim())
      .join(", ") || "Location unspecified"
  );
}

export function deleteTemplate(
  store: Store,
  id: string,
  defaults: Profile[],
): Store {
  return {
    ...store,
    templates: (store.templates ?? defaults).filter(
      (template) => template.id !== id,
    ),
  };
}

export function deleteProgram(store: Store, id: string): Store {
  const deleted = new Set(
    store.tasks.filter((task) => task.programId === id).map((task) => task.id),
  );
  return {
    ...store,
    programs: store.programs.filter((program) => program.id !== id),
    tasks: store.tasks
      .filter((task) => task.programId !== id)
      .map((task) =>
        task.dependencies.some((dependency) => deleted.has(dependency))
          ? {
              ...task,
              dependencies: task.dependencies.filter(
                (dependency) => !deleted.has(dependency),
              ),
            }
          : task,
      ),
    activity: store.activity.filter((item) => item.programId !== id),
  };
}
