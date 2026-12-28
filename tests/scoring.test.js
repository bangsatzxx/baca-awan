import assert from "node:assert/strict";
import test from "node:test";
import { scoreObservation } from "../src/scoring.js";

test("cumulus kecil yang stabil cenderung aman", () => {
  const result = scoreObservation({
    cloudType: "cumulus-small",
    growth: "stable",
    darkness: "light",
    windSpeed: 10,
    windShift: "steady",
    humidity: "normal",
    signs: [],
  });
  assert.equal(result.verdict, "Cenderung aman");
  assert.ok(result.score < 25);
});

test("cumulonimbus gelap dengan guntur siap-siap hujan", () => {
  const result = scoreObservation({
    cloudType: "cumulonimbus",
    growth: "growing-fast",
    darkness: "dark",
    windSpeed: 35,
    windShift: "sudden-cold",
    humidity: "very-muggy",
    signs: ["anvil", "scud", "thunder"],
  });
  assert.equal(result.score, 100);
  assert.equal(result.verdict, "Siap-siap hujan");
});

test("awan yang menyusut menurunkan skor", () => {
  const stable = scoreObservation({ cloudType: "cumulus-growing", growth: "stable" });
  const shrinking = scoreObservation({ cloudType: "cumulus-growing", growth: "shrinking" });
  assert.ok(shrinking.score < stable.score);
});
