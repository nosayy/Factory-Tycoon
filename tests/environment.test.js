import test from "node:test";
import assert from "node:assert/strict";
import { createEnvironmentState, updateEnvironment, getDaylight } from "../Core/environment.js";

test("environment starts in daylight cycle with clear weather", () => {
  const environment = createEnvironmentState();
  assert.equal(environment.elapsed, 0);
  assert.equal(environment.weather, "clear");
  assert.ok(getDaylight(environment) >= 0.12 && getDaylight(environment) <= 1);
});

test("weather advances through the deterministic sequence", () => {
  const state = { environment: createEnvironmentState() };
  for (let i = 0; i < 312; i += 1) updateEnvironment(state, 0.25);
  assert.equal(state.environment.weather, "wind");
  assert.ok(Math.abs(state.environment.elapsed - 78) < 0.001);
});

test("daylight follows a 240-second cycle", () => {
  const environment = createEnvironmentState();
  const midnight = getDaylight(environment);
  environment.elapsed = 120;
  const midday = getDaylight(environment);
  environment.elapsed = 240;
  const nextMidnight = getDaylight(environment);
  assert.ok(midday > midnight);
  assert.ok(Math.abs(midnight - nextMidnight) < 0.000001);
});

test("environment update ignores invalid or non-positive time steps", () => {
  const state = { environment: createEnvironmentState() };
  updateEnvironment(state, -1);
  updateEnvironment(state, Number.NaN);
  assert.equal(state.environment.elapsed, 0);
});
