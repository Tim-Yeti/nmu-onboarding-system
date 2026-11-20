import { citiesByState } from "./us-places-2026.ts";

export const usStates = Object.keys(citiesByState);

export function citiesForState(state: string, currentCity = "") {
  const cities = citiesByState[state] ?? [];
  const existing = currentCity.trim();
  if (!existing || cities.some((city) => city.toLowerCase() === existing.toLowerCase())) {
    return cities;
  }
  return [...cities, existing].sort((a, b) => a.localeCompare(b));
}
