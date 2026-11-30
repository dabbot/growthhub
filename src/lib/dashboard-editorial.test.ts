import { describe, expect, it } from "vitest";
import { reviewedDashboard, type EditorialSection } from "./dashboard-editorial";
import type { SectionContent } from "./sections";

const content: SectionContent = { title: "Gold loans", headline: "", summary: "", metrics: [], table: { title: "", columns: [], rows: [] }, bullets: [], why_it_matters: "" };
const map = ["market", "marketing", "opportunity"].map((key) => ({ key, label: key, include: true, angle: key }));
describe("Dashboard editorial review", () => {
  it("keeps core sections (ASO, marketing audit, agents) even when the review drops them", () => {
    const coreMap = ["market", "aso", "agents", "marketing"].map((key) => ({ key, label: key, include: true, angle: key }));
    const drafts = coreMap.map(({ key }) => ({ key, content }));
    expect(reviewedDashboard(drafts, [{ key: "market", content }], coreMap, "Lending").map.map((e) => e.key).sort()).toEqual(["agents", "aso", "market", "marketing"]);
  });
  it("keeps meaningful analyses (market, opportunity) when the review drops them, but may drop meta sections like The Story", () => {
    const m = ["market", "opportunity", "marketing", "story"].map((key) => ({ key, label: key, include: true, angle: key }));
    const drafts = m.map(({ key }) => ({ key, content }));
    expect(reviewedDashboard(drafts, [{ key: "marketing", content }], m, "Lending").map.map((entry) => entry.key).sort()).toEqual(["market", "marketing", "opportunity"]);
  });
  it("gives the advertised 0.76% starting rate one metric home rather than repeating it in experiments and market sizing", () => {
    const drafts: EditorialSection[] = map.map(({ key }) => ({ key, content: { ...content, metrics: [{ label: key === "market" ? "Advertised entry rate" : "Advertised starting interest rate", value: "0.76% per month", badge: "reported", note: "Advertised, not universal" }] } }));
    const result = reviewedDashboard(drafts, drafts, map, "Lending");
    expect(result.sections.find((entry) => entry.key === "marketing")?.content.metrics[0]?.value).toBe("0.76% per month");
    expect(result.sections.find((entry) => entry.key === "opportunity")?.content.metrics).toEqual([]);
    expect(result.sections.find((entry) => entry.key === "market")?.content.metrics).toEqual([]);
  });
  it("rejects empty or invented review output before saved data is replaced", () => {
    expect(() => reviewedDashboard([{ key: "market", content }], [], map, "Lending")).toThrow();
    expect(() => reviewedDashboard([{ key: "market", content }], [{ key: "made-up", content }], map, "Lending")).toThrow();
  });
});