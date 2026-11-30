import { describe, expect, it } from "vitest";
import { selectedSections, industrySectionMap } from "./sections";

describe("Industry dashboard", () => {
  it("always builds the analysis sections (cross-sell, unit economics…) but skips unselected meta sections", () => {
    const map = industrySectionMap([{ key: "cross-sell", label: "x", angle: "", include: false }, { key: "story", label: "Story", angle: "", include: false }], "Software");
    const keys = selectedSections(map).map((section) => section.key);
    expect(keys).toContain("cross-sell");
    expect(keys).toContain("unit-economics");
    expect(keys).not.toContain("story");
    expect(keys).toHaveLength(18);
  });
  it("always includes ASO, marketing audit, growth agents and the other core sections", () => {
    const keys = industrySectionMap([], "Lending").map((section) => section.key);
    for (const key of ["aso", "marketing", "agents", "campaigns", "playbook", "experiments", "competitors"]) expect(keys).toContain(key);
  });
  it("preserves industry-specific labels and angles", () => {
    const entry = { key: "universe", label: "Patient Universe", include: true, angle: "Patients seeking remote consultations" };
    expect(industrySectionMap([entry], "Healthcare").find((s) => s.key === "universe")).toEqual(entry);
  });
  it("uses the industry when a generated label or angle is blank", () => {
    const market = industrySectionMap([{ key: "market", label: " ", angle: " ", include: true }], "Healthcare")[0];
    expect(market?.label).toBe("Healthcare · The Addressable Market");
    expect(market?.angle).toContain("Healthcare industry");
  });
});