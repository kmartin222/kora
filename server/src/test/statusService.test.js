import assert from "node:assert/strict";
import { test } from "node:test";
import { computeFinalReleaseStatus } from "../services/statusService.js";

const noOverride = { active: false };
const activeOverride = { active: true };

test("not_inspected mechanic status blocks release regardless of driver status", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "not_inspected", driverPreTripStatus: "passed", supervisorOverride: noOverride }),
    "awaiting_mechanic_inspection",
  );
});

test("mechanic ready + driver not started => awaiting driver pretrip", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "ready", driverPreTripStatus: "not_started", supervisorOverride: noOverride }),
    "awaiting_driver_pretrip",
  );
});

test("mechanic ready + driver passed => released", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "ready", driverPreTripStatus: "passed", supervisorOverride: noOverride }),
    "released",
  );
});

test("mechanic ready_with_advisory + driver passed => released_with_restrictions (advisory downgrades a clean driver pass)", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "ready_with_advisory", driverPreTripStatus: "passed", supervisorOverride: noOverride }),
    "released_with_restrictions",
  );
});

test("CRITICAL RULE: driver passed can never override mechanic out_of_service without an override", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "out_of_service", driverPreTripStatus: "passed", supervisorOverride: noOverride }),
    "out_of_service",
  );
});

test("CRITICAL RULE: driver passed can never override mechanic restricted without an override", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "restricted", driverPreTripStatus: "passed", supervisorOverride: noOverride }),
    "awaiting_supervisor_decision",
  );
});

test("a supervisor override on out_of_service can only ever produce a restricted release, never a clean release", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "out_of_service", driverPreTripStatus: "passed", supervisorOverride: activeOverride }),
    "released_with_restrictions",
  );
});

test("a supervisor override on restricted + driver passed => released_with_restrictions", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "restricted", driverPreTripStatus: "passed", supervisorOverride: activeOverride }),
    "released_with_restrictions",
  );
});

test("a supervisor override on restricted + driver not yet started => still awaiting driver pretrip", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "restricted", driverPreTripStatus: "not_started", supervisorOverride: activeOverride }),
    "awaiting_driver_pretrip",
  );
});

test("supervisor_review_required always routes to awaiting_supervisor_decision", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "supervisor_review_required", driverPreTripStatus: "passed", supervisorOverride: noOverride }),
    "awaiting_supervisor_decision",
  );
});

test("driver failed or override_required with a clean mechanic => awaiting_supervisor_decision, never auto-released", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "ready", driverPreTripStatus: "failed", supervisorOverride: noOverride }),
    "awaiting_supervisor_decision",
  );
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "ready", driverPreTripStatus: "override_required", supervisorOverride: noOverride }),
    "awaiting_supervisor_decision",
  );
});

test("driver completed_with_defects + mechanic ready => released_with_restrictions", () => {
  assert.equal(
    computeFinalReleaseStatus({ mechanicReadinessStatus: "ready", driverPreTripStatus: "completed_with_defects", supervisorOverride: noOverride }),
    "released_with_restrictions",
  );
});

test("rejects an invalid mechanic status", () => {
  assert.throws(() => computeFinalReleaseStatus({ mechanicReadinessStatus: "bogus", driverPreTripStatus: "passed", supervisorOverride: noOverride }));
});
