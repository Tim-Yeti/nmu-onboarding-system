import { isDate } from "./task-filters.ts";

export function formatEnglishDate(value: string) {
  return isDate(value)
    ? `${value.slice(5, 7)}/${value.slice(8, 10)}/${value.slice(0, 4)}`
    : "";
}

// Empty values clear optional date filters. Invalid text never becomes a stored date.
export function parseEnglishDate(text: string): string | null {
  const value = text.trim();
  if (!value) return "";
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const iso = `${match[3]}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`;
  return isDate(iso) ? iso : null;
}
