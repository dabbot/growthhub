import { industrySectionMap, isKeptSection, type SectionContent, type SectionMapEntry } from "./sections";

export type EditorialSection = { key: string; content: SectionContent };

/** Validate the review before replacing any saved content. */
export function reviewedDashboard(drafts: EditorialSection[], reviewed: EditorialSection[], map: SectionMapEntry[], sector: string) {
  const keys = new Set(drafts.map((draft) => draft.key));
  const seen = new Set<string>();
  if (!reviewed.length) throw new Error("The editorial review returned no useful sections. Your original content is preserved.");
  for (const section of reviewed) {
    if (!keys.has(section.key) || seen.has(section.key)) throw new Error("The editorial review returned an invalid section list. Your original content is preserved.");
    seen.add(section.key);
  }
  // The editor may rewrite analysis sections but only drop optional meta ones.
  reviewed = [...reviewed, ...drafts.filter((draft) => isKeptSection(draft.key) && !seen.has(draft.key))];
  for (const section of reviewed) seen.add(section.key);
  const selected = industrySectionMap(map.filter((entry) => seen.has(entry.key)).map((entry) => ({ ...entry, include: true })), sector).filter((entry) => seen.has(entry.key));
  if (selected.length !== reviewed.length) throw new Error("The editorial review could not match the selected sections.");
  // An advertised rate is an offer fact, not a market/experiment metric. Give it
  // one home even if the model repeats it under slightly different labels.
  const rateOwner = reviewed.find((section) => section.key === "marketing" && section.content.metrics.some(isAdvertisedRate))
    ?? reviewed.find((section) => section.content.metrics.some(isAdvertisedRate));
  const content = reviewed.map((section) => ({
    ...section,
    content: { ...section.content, metrics: section.content.metrics.filter((metric) => !isAdvertisedRate(metric) || section.key === rateOwner?.key) },
  }));
  return { map: selected, sections: content };
}

function isAdvertisedRate(metric: SectionContent["metrics"][number]) {
  return /rate|interest/i.test(metric.label) && /advertised|starting|entry|from/i.test(`${metric.label} ${metric.value}`);
}