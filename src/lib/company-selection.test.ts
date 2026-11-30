import { describe, expect, it } from "vitest";
import { availableCompanies, selectedCompany } from "./company-selection";
import type { AccessCompany } from "./onboarding.functions";

function company(id: string, demo: boolean): AccessCompany {
  return { id, demo, slug: id, name: id, sector: null, status: "approved", build_status: "queued", build_step: null, build_error: null, section_map: [], one_liner: null, website_url: null, isOwner: false };
}

describe("Company onboarding", () => {
  it("removes demo companies from the workspace list", () => {
    expect(availableCompanies([company("acme", true), company("real", false)]).map((c) => c.id)).toEqual(["real"]);
  });
  it("has no selected company when only the demo exists", () => {
    expect(selectedCompany([company("acme", true)], "acme")).toBeNull();
  });
  it("ignores a saved demo choice and opens a real company", () => {
    expect(selectedCompany([company("acme", true), company("real", false)], "acme")?.id).toBe("real");
  });
});