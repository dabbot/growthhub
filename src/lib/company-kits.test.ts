import { describe, expect, it } from "vitest";
import { normaliseKit, rice } from "./company-kits";

describe("normaliseKit", () => {
  it("clamps AI scores into the tool's ranges", () => {
    const k = normaliseKit("marketing", { channels: [{ channel: "Search", offer_clarity: 9, persona_fit: -2, proof: "x" }], plan: [{ priority: "urgent", action: "a" }] });
    expect(k.channels[0]).toMatchObject({ offer_clarity: 5, persona_fit: 1, proof: 3 });
    expect(k.plan[0]!.priority).toBe("next");
  });
  it("rejects an empty kit instead of showing a blank tool", () => {
    expect(() => normaliseKit("competitors", { competitors: [] })).toThrow();
  });
  it("keeps experiment status and scores RICE", () => {
    const k = normaliseKit("experiments", { experiments: [{ title: "t", reach: 100, impact: 2, confidence: 50, effort: 2, status: "won" }] });
    expect(k.experiments[0]!.status).toBe("won");
    expect(rice(k.experiments[0]!)).toBe(50);
  });
});
