import { SECTIONS, type SectionMapEntry } from "./sections";

/** Preserve all 22 sections even when the model omits, repeats, or excludes a key. */
export function industrySectionMap(entries: SectionMapEntry[], sector: string): SectionMapEntry[] {
  return SECTIONS.map((section) => {
    const entry = entries.find((candidate) => candidate.key === section.key);
    return {
      key: section.key,
      label: entry?.label.trim() || `${sector} · ${section.label}`,
      include: true,
      angle: entry?.angle.trim() || `For the ${sector} industry: ${section.intent}`,
    };
  });
}
