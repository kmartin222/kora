import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import request from "supertest";
import { buildTestApp } from "./testApp.js";
import { buildMechanicReadinessTemplate } from "../seed/mechanicTemplateData.js";

process.env.NODE_ENV = "test";

const COMPANY_A = "company-a";
const COMPANY_B = "company-b";

let app;
let repos;
let template;

async function tokenFor({ userId, companyId, role }) {
  const res = await request(app).post("/api/auth/token").send({ userId, companyId, role, name: userId });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.accessToken;
}

function authed(token) {
  return { Authorization: `Bearer ${token}` };
}

let mechanicToken;
let supervisorToken;
let driverToken;
let otherCompanyToken;

before(async () => {
  const built = buildTestApp();
  app = built.app;
  repos = built.repos;
  template = await repos.templates.create(buildMechanicReadinessTemplate());

  mechanicToken = await tokenFor({ userId: "mech-1", companyId: COMPANY_A, role: "mechanic" });
  supervisorToken = await tokenFor({ userId: "sup-1", companyId: COMPANY_A, role: "supervisor" });
  driverToken = await tokenFor({ userId: "drv-1", companyId: COMPANY_A, role: "driver" });
  otherCompanyToken = await tokenFor({ userId: "mech-b", companyId: COMPANY_B, role: "mechanic" });
});

after(async () => {
  repos.inspections._reset();
  repos.defects._reset();
  repos.workOrders._reset();
  repos.auditLogs._reset();
  repos.templates._reset();
});

function allItemIds(tmpl) {
  return tmpl.sections.flatMap((s) => s.items.map((i) => ({ ...i, section: s.label })));
}

async function answerAllItems(inspectionId, token, { failItemId } = {}) {
  for (const item of allItemIds(template)) {
    const result = item.itemId === failItemId ? "fail" : "pass";
    const res = await request(app)
      .patch(`/api/mechanic-inspections/${inspectionId}/draft`)
      .set(authed(token))
      .send({ response: { itemId: item.itemId, section: item.section, label: item.label, result } });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    if (item.requiresPhoto) {
      const photoRes = await request(app)
        .post(`/api/mechanic-inspections/${inspectionId}/media`)
        .set(authed(token))
        .send({ itemId: item.itemId, storagePath: `company-a/${inspectionId}/${item.itemId}.jpg`, fileName: `${item.itemId}.jpg` });
      assert.equal(photoRes.status, 201, JSON.stringify(photoRes.body));
    }
  }
}

test("a driver cannot start a mechanic inspection", async () => {
  const res = await request(app).post("/api/mechanic-inspections/start").set(authed(driverToken)).send({ vehicleId: "veh-1", templateId: template.id });
  assert.equal(res.status, 403);
});

test("full happy path: mechanic clears the vehicle ready, then driver pretrip sync releases it", async () => {
  const vehicleId = "veh-happy";
  const start = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  assert.equal(start.status, 201);
  assert.equal(start.body.status, "draft");

  const midStatus = await request(app).get(`/api/vehicles/${vehicleId}/status`).set(authed(mechanicToken));
  assert.equal(midStatus.body.mechanicReadinessStatus, "inspection_in_progress");
  assert.equal(midStatus.body.finalReleaseStatus, "awaiting_mechanic_inspection");

  await answerAllItems(start.body.id, mechanicToken);

  const review = await request(app).get(`/api/mechanic-inspections/${start.body.id}/review`).set(authed(mechanicToken));
  assert.equal(review.status, 200);
  assert.equal(review.body.missingRequired.length, 0);
  assert.equal(review.body.missingPhotos.length, 0);
  assert.equal(review.body.recommendedMechanicReadinessStatus, "ready");

  const submit = await request(app)
    .post(`/api/mechanic-inspections/${start.body.id}/submit`)
    .set(authed(mechanicToken))
    .send({ finalDecision: "ready", mileage: 50123, engineHours: 812, attestation: { attestedBy: "mech-1", certifiedText: "I certify this inspection is accurate." } });
  assert.equal(submit.status, 200, JSON.stringify(submit.body));
  assert.equal(submit.body.inspection.result, "pass");
  assert.equal(submit.body.vehicleStatus.mechanicReadinessStatus, "ready");
  assert.equal(submit.body.vehicleStatus.finalReleaseStatus, "awaiting_driver_pretrip");
  assert.equal(submit.body.vehicleStatus.lastMechanicInspectionId, start.body.id);

  const driverSync = await request(app)
    .patch(`/api/vehicles/${vehicleId}/driver-pretrip-status`)
    .set(authed(driverToken))
    .send({ status: "passed", driverInspectionId: "pg-inspection-123" });
  assert.equal(driverSync.status, 200);
  assert.equal(driverSync.body.finalReleaseStatus, "released");
  assert.equal(driverSync.body.driverPreTripStatus, "passed");
});

test("critical brake failure blocks the mechanic from self-clearing, requires out_of_service, and only a supervisor override can release it", async () => {
  const vehicleId = "veh-critical";
  const start = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  await answerAllItems(start.body.id, mechanicToken, { failItemId: "brakes" });

  const itemAction = await request(app)
    .post(`/api/mechanic-inspections/${start.body.id}/item-actions`)
    .set(authed(mechanicToken))
    .send({ itemId: "brakes", action: "create_defect", payload: { description: "Rear brake pads worn to metal", severity: "critical" } });
  assert.equal(itemAction.status, 201, JSON.stringify(itemAction.body));
  assert.ok(itemAction.body.defect.id);

  const review = await request(app).get(`/api/mechanic-inspections/${start.body.id}/review`).set(authed(mechanicToken));
  assert.equal(review.body.recommendedMechanicReadinessStatus, "out_of_service");

  const blockedSubmit = await request(app)
    .post(`/api/mechanic-inspections/${start.body.id}/submit`)
    .set(authed(mechanicToken))
    .send({ finalDecision: "ready", attestation: { attestedBy: "mech-1", certifiedText: "certify" } });
  assert.equal(blockedSubmit.status, 400);
  assert.match(blockedSubmit.body.error, /cannot self-clear/);

  const okSubmit = await request(app)
    .post(`/api/mechanic-inspections/${start.body.id}/submit`)
    .set(authed(mechanicToken))
    .send({ finalDecision: "out_of_service", attestation: { attestedBy: "mech-1", certifiedText: "certify" } });
  assert.equal(okSubmit.status, 200, JSON.stringify(okSubmit.body));
  assert.equal(okSubmit.body.vehicleStatus.finalReleaseStatus, "out_of_service");
  assert.equal(okSubmit.body.vehicleStatus.mechanicReadinessStatus, "out_of_service");

  // a driver pass must never override this
  const driverSync = await request(app)
    .patch(`/api/vehicles/${vehicleId}/driver-pretrip-status`)
    .set(authed(driverToken))
    .send({ status: "passed" });
  assert.equal(driverSync.body.finalReleaseStatus, "out_of_service");

  // a driver cannot self-issue a supervisor override
  const driverOverrideAttempt = await request(app)
    .post(`/api/vehicles/${vehicleId}/supervisor-override`)
    .set(authed(driverToken))
    .send({ reason: "nope" });
  assert.equal(driverOverrideAttempt.status, 403);

  // supervisor override requires a written reason
  const emptyReason = await request(app).post(`/api/vehicles/${vehicleId}/supervisor-override`).set(authed(supervisorToken)).send({ reason: "  " });
  assert.equal(emptyReason.status, 400);

  const override = await request(app)
    .post(`/api/vehicles/${vehicleId}/supervisor-override`)
    .set(authed(supervisorToken))
    .send({ reason: "Vehicle towed to inspect brakes; cleared for a supervised return to yard only.", newMechanicStatus: "restricted" });
  assert.equal(override.status, 201, JSON.stringify(override.body));
  assert.equal(override.body.finalReleaseStatus, "released_with_restrictions");

  const auditLog = await request(app).get("/api/audit-logs?entityType=vehicle&entityId=" + vehicleId).set(authed(supervisorToken));
  assert.equal(auditLog.status, 200);
  const overrideEntry = auditLog.body.find((e) => e.action === "supervisor_override");
  assert.ok(overrideEntry, "expected a supervisor_override audit log entry");
  assert.equal(overrideEntry.actorId, "sup-1");
  assert.ok(overrideEntry.reason.includes("towed"));
  assert.ok(overrideEntry.metadata.date);
});

test("company isolation: a mechanic from company B cannot read company A's inspection", async () => {
  const vehicleId = "veh-isolated";
  const start = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  const res = await request(app).get(`/api/mechanic-inspections/${start.body.id}`).set(authed(otherCompanyToken));
  assert.equal(res.status, 403);
});

test("only the inspecting mechanic (or a supervisor) can modify a draft", async () => {
  const vehicleId = "veh-owner-check";
  const start = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  const otherMechanicToken = await tokenFor({ userId: "mech-2", companyId: COMPANY_A, role: "mechanic" });

  const blocked = await request(app)
    .patch(`/api/mechanic-inspections/${start.body.id}/draft`)
    .set(authed(otherMechanicToken))
    .send({ diagnosticNotes: "trying to edit someone else's draft" });
  assert.equal(blocked.status, 403);

  const supervisorEdit = await request(app)
    .patch(`/api/mechanic-inspections/${start.body.id}/draft`)
    .set(authed(supervisorToken))
    .send({ diagnosticNotes: "supervisor can co-edit" });
  assert.equal(supervisorEdit.status, 200);
});

test("submit rejects when required items are missing", async () => {
  const vehicleId = "veh-incomplete";
  const start = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  const res = await request(app)
    .post(`/api/mechanic-inspections/${start.body.id}/submit`)
    .set(authed(mechanicToken))
    .send({ finalDecision: "ready", attestation: { attestedBy: "mech-1", certifiedText: "certify" } });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /Missing required items/);
});

test("draft resume: starting again on the same vehicle returns the existing draft instead of creating a duplicate", async () => {
  const vehicleId = "veh-resume";
  const first = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  const second = await request(app).post("/api/mechanic-inspections/start").set(authed(mechanicToken)).send({ vehicleId, templateId: template.id });
  assert.equal(first.body.id, second.body.id);

  const draft = await request(app).get(`/api/mechanic-inspections/draft?vehicleId=${vehicleId}`).set(authed(mechanicToken));
  assert.equal(draft.body.id, first.body.id);
});
