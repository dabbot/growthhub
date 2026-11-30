import { test } from "node:test";
import assert from "node:assert/strict";
import { SECTIONS } from "./sections";
import { industrySectionMap } from "./industry-section-map";

test("all 22 sections survive omissions, duplicates, and exclusions", () => {
  const map = industrySectionMap([{ key: "market", label: "Software Team Market", angle: "Size software teams", include: false }, { key: "market", label: "Duplicate", angle: "Duplicate", include: true }], "Software");
  assert.equal(map.length, 22);
  assert.equal(new Set(map.map((section) => section.key)).size, 22);
  assert.equal(map.every((section) => section.include), true);
  assert.deepEqual(map.map((section) => section.key), SECTIONS.map((section) => section.key));
});
test("industry-specific labels and angles survive", () => {
  const entry = { key: "universe", label: "Patient Universe", include: true, angle: "Patients seeking remote consultations" };
  assert.deepEqual(industrySectionMap([entry], "Healthcare").find((s) => s.key === "universe"), entry);
});
test("blank model labels and angles fall back to the industry", () => {
  const market = industrySectionMap([{ key: "market", label: " ", angle: " ", include: false }], "Healthcare")[0];
  assert.equal(market?.label, "Healthcare · The Addressable Market");
  assert.match(market?.angle ?? "", /Healthcare industry/);
});
