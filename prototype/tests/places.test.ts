import { test } from "node:test";
import assert from "node:assert/strict";
import { citiesForState, usStates } from "../lib/places.ts";

test("city suggestions come from the selected state, not existing projects", () => {
  assert.ok(usStates.includes("WA"));
  assert.ok(citiesForState("WA").includes("Spokane"));
  assert.ok(citiesForState("OR").includes("Portland"));
  assert.ok(!citiesForState("OR").includes("Seattle"));
  assert.deepEqual(citiesForState(""), []);
});

test("editing retains an existing city absent from the Census list", () => {
  assert.ok(citiesForState("WA", "Custom Pool Community").includes("Custom Pool Community"));
  assert.equal(citiesForState("WA", "Seattle").filter(city => city === "Seattle").length, 1);
});
