import { describe, expect, it } from "vitest";
import { isQuantitative, reviewedDashboard, type EditorialSection } from "./dashboard-editorial";
import type { SectionContent } from "./sections";

const content: SectionContent = { title: "Sample section", headline: "", summary: "", metrics: [], table: { title: "", columns: [], rows: [] }, bullets: [], why_it_matters: "" };
const map = ["market", "marketing", "opportunity"].map((key) => ({ key, label: key, include: true, angle: key }));
describe("Dashboard editorial review", () => {
  it("keeps core sections (ASO, marketing audit, agents) even when the review drops them", () => {
    const coreMap = ["market", "aso", "agents", "marketing"].map((key) => ({ key, label: key, include: true, angle: key }));
    const drafts = coreMap.map(({ key }) => ({ key, content }));
    expect(reviewedDashboard(drafts, [{ key: "market", content }], coreMap, "Retail").map.map((e) => e.key).sort()).toEqual(["agents", "aso", "market", "marketing"]);
  });
  it("keeps meaningful analyses (market, opportunity) when the review drops them, but may drop meta sections like The Story", () => {
    const m = ["market", "opportunity", "marketing", "story"].map((key) => ({ key, label: key, include: true, angle: key }));
    const drafts = m.map(({ key }) => ({ key, content }));
    expect(reviewedDashboard(drafts, [{ key: "marketing", content }], m, "Retail").map.map((entry) => entry.key).sort()).toEqual(["market", "marketing", "opportunity"]);
  });
  it("gives an advertised starting rate one metric home rather than repeating it in experiments and market sizing", () => {
    const drafts: EditorialSection[] = map.map(({ key }) => ({ key, content: { ...content, metrics: [{ label: key === "market" ? "Advertised entry rate" : "Advertised starting interest rate", value: "1.5% per month", badge: "reported", note: "Advertised, not universal" }] } }));
    const result = reviewedDashboard(drafts, drafts, map, "Retail");
    expect(result.sections.find((entry) => entry.key === "marketing")?.content.metrics[0]?.value).toBe("1.5% per month");
    expect(result.sections.find((entry) => entry.key === "opportunity")?.content.metrics).toEqual([]);
    expect(result.sections.find((entry) => entry.key === "market")?.content.metrics).toEqual([]);
  });
  it("rejects empty or invented review output before saved data is replaced", () => {
    expect(() => reviewedDashboard([{ key: "market", content }], [], map, "Retail")).toThrow();
    expect(() => reviewedDashboard([{ key: "market", content }], [{ key: "made-up", content }], map, "Retail")).toThrow();
  });
  it("treats a section without numeric metrics (a methodology, 'unknown') as not useful", () => {
    const metric = (value: string) => ({ label: "x", value, badge: "modelled" as const, note: "" });
    expect(isQuantitative({ ...content, metrics: [metric("Unknown"), metric("TBD"), metric("See framework")] })).toBe(false);
    expect(isQuantitative({ ...content, metrics: [metric("₹4.5 lakh cr"), metric("12%"), metric("3.2 crore")] })).toBe(true);
  });
  it("keeps the numeric draft when the editor strips its numbers out", () => {
    const m = [{ key: "market", label: "market", include: true, angle: "" }];
    const metric = (value: string) => ({ label: "x", value, badge: "modelled" as const, note: "" });
    const draft = { key: "market", content: { ...content, metrics: [metric("10"), metric("20%"), metric("₹3 cr")] } };
    const result = reviewedDashboard([draft], [{ key: "market", content }], m, "Retail");
    expect(result.sections[0]?.content.metrics).toHaveLength(3);
  });
});
