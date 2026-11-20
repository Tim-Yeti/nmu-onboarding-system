import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync(
  new URL("../app/ui-system.css", import.meta.url),
  "utf8",
);
const tokens = Object.fromEntries(
  [...css.matchAll(/--(ui-[\w-]+)\s*:\s*(#[0-9a-f]{6})/gi)].map((match) => [
    match[1],
    match[2],
  ]),
);
function luminance(hex: string) {
  const rgb = hex
    .slice(1)
    .match(/../g)!
    .map((channel) => {
      const value = parseInt(channel, 16) / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
test("NMU text, primary action, and semantic status palettes meet AA text contrast", () => {
  for (const [foreground, background] of [
    [tokens["ui-text"], tokens["ui-surface"]],
    [tokens["ui-muted"], tokens["ui-surface"]],
    [tokens["ui-muted"], tokens["ui-canvas"]],
    [tokens["ui-surface"], tokens["ui-action"]],
    [tokens["ui-danger"], tokens["ui-danger-soft"]],
    [tokens["ui-success"], tokens["ui-success-soft"]],
    [tokens["ui-waiting"], tokens["ui-waiting-soft"]],
    [tokens["ui-priority"], tokens["ui-priority-soft"]],
    ["#255a76", "#eaf2f8"],
  ]) {
    assert.ok(
      foreground && background,
      "Each tested palette must have defined colors",
    );
    assert.ok(
      contrast(foreground, background) >= 4.5,
      `${foreground} on ${background} must have at least 4.5:1 contrast`,
    );
  }
});
