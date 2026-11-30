import { test } from "node:test";
import assert from "node:assert/strict";
import { availableCompanies, selectedCompany } from "./company-selection";
import type { AccessCompany } from "./onboarding.functions";
function company(id: string, demo: boolean): AccessCompany {
  return { id, demo, slug: id, name: id, sector: null, status: "approved", build_status: "queued", build_step: null, build_error: null, section_map: [], one_liner: null, website_url: null, isOwner: false };
}
test("demo companies are absent from the workspace list", () => {
  assert.deepEqual(availableCompanies([company("acme", true), company("real", false)]).map((c) => c.id), ["real"]);
});
test("a demo-only workspace has no selected company", () => {
  assert.equal(selectedCompany([company("acme", true)], "acme"), null);
});
test("a stale saved demo choice opens a real company instead", () => {
  assert.equal(selectedCompany([company("acme", true), company("real", false)], "acme")?.id, "real");
});
