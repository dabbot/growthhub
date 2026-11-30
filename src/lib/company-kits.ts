/**
 * Structured, company-specific data behind the interactive core tools
 * (Competitors, Marketing Audit, ASO & SEO, Playbook, Experiments).
 * Generated once per company from its own dashboard; never demo data. Client-safe.
 */
export const KIT_KINDS = ["competitors", "marketing", "aso", "playbook", "experiments"] as const;
export type KitKind = (typeof KIT_KINDS)[number];

export type Level = "high" | "medium" | "low";
export type Effort = "Low" | "Medium" | "High";
export type Horizon = "Now" | "Next" | "Later";

export type CompetitorsKit = {
  competitors: { name: string; positioning: string; reach: string; strength: string; weakness: string; threat: Level; how_to_win: string; scores: { reach: number; product: number; price: number; trust: number } }[];
  takeaways: { title: string; text: string }[];
};
export type MarketingKit = {
  channels: { channel: string; observed: string; offer_clarity: number; persona_fit: number; proof: number; cta: number; landing_match: number; verdict: string; fixes: string[] }[];
  plan: { priority: "now" | "next" | "later"; action: string; channel: string; why: string; metric: string }[];
};
export type AsoKit = {
  apps: { name: string; listing: string; rating: string; verdict: string }[];
  themes: { app: string; theme: string; weight: Level; detail: string }[];
  keywords: { keyword: string; intent: string; priority: Level; page: string }[];
  fixes: { area: "ASO" | "SEO"; fix: string; why: string; effort: Effort; horizon: Horizon; measure: string }[];
  bets: { title: string; target: string; insight: string; build: string; effort: Effort }[];
};
export type PlaybookKit = {
  plays: { name: string; segment: string; lever: string; channel: string; owner: string; reach_k: number; conversion_pct: number; impact: number; effort: number; rationale: string }[];
};
export type ExpStatus = "backlog" | "prioritised" | "in_flight" | "won" | "killed";
export type KitExperiment = { id: string; title: string; segment: string; channel: string; reach: number; impact: number; confidence: number; effort: number; status: ExpStatus; result?: string };
export type ExperimentsKit = { experiments: KitExperiment[] };

export type KitMap = { competitors: CompetitorsKit; marketing: MarketingKit; aso: AsoKit; playbook: PlaybookKit; experiments: ExperimentsKit };

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const num = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export const rice = (e: Pick<KitExperiment, "reach" | "impact" | "confidence" | "effort">) =>
  (e.reach * e.impact * (e.confidence / 100)) / Math.max(e.effort, 0.5);

/** Clamp and clean AI output so the tools never render broken values. Throws when the kit is empty. */
export function normaliseKit<K extends KitKind>(kind: K, raw: unknown): KitMap[K] {
  const r = (raw ?? {}) as Record<string, unknown>;
  const L = ["high", "medium", "low"] as const;
  const E = ["Low", "Medium", "High"] as const;
  let out: unknown;
  let size = 0;
  if (kind === "competitors") {
    const competitors = arr<Record<string, unknown>>(r["competitors"]).filter((c) => str(c["name"])).slice(0, 8).map((c) => {
      const s = (c["scores"] ?? {}) as Record<string, unknown>;
      return { name: str(c["name"]), positioning: str(c["positioning"]), reach: str(c["reach"]), strength: str(c["strength"]), weakness: str(c["weakness"]), threat: pick(c["threat"], L, "medium"), how_to_win: str(c["how_to_win"]),
        scores: { reach: num(s["reach"], 0, 10, 5), product: num(s["product"], 0, 10, 5), price: num(s["price"], 0, 10, 5), trust: num(s["trust"], 0, 10, 5) } };
    });
    size = competitors.length;
    out = { competitors, takeaways: arr<Record<string, unknown>>(r["takeaways"]).slice(0, 4).map((t) => ({ title: str(t["title"]), text: str(t["text"]) })) };
  } else if (kind === "marketing") {
    const channels = arr<Record<string, unknown>>(r["channels"]).filter((c) => str(c["channel"])).slice(0, 8).map((c) => ({
      channel: str(c["channel"]), observed: str(c["observed"]), verdict: str(c["verdict"]), fixes: arr<unknown>(c["fixes"]).map(str).filter(Boolean).slice(0, 5),
      offer_clarity: num(c["offer_clarity"], 1, 5, 3), persona_fit: num(c["persona_fit"], 1, 5, 3), proof: num(c["proof"], 1, 5, 3), cta: num(c["cta"], 1, 5, 3), landing_match: num(c["landing_match"], 1, 5, 3) }));
    size = channels.length;
    out = { channels, plan: arr<Record<string, unknown>>(r["plan"]).slice(0, 12).map((p) => ({ priority: pick(p["priority"], ["now", "next", "later"] as const, "next"), action: str(p["action"]), channel: str(p["channel"]), why: str(p["why"]), metric: str(p["metric"]) })) };
  } else if (kind === "aso") {
    const fixes = arr<Record<string, unknown>>(r["fixes"]).filter((f) => str(f["fix"])).slice(0, 14).map((f) => ({ area: pick(f["area"], ["ASO", "SEO"] as const, "SEO"), fix: str(f["fix"]), why: str(f["why"]), effort: pick(f["effort"], E, "Medium"), horizon: pick(f["horizon"], ["Now", "Next", "Later"] as const, "Next"), measure: str(f["measure"]) }));
    size = fixes.length;
    out = {
      apps: arr<Record<string, unknown>>(r["apps"]).filter((a) => str(a["name"])).slice(0, 5).map((a) => ({ name: str(a["name"]), listing: str(a["listing"]), rating: str(a["rating"]), verdict: str(a["verdict"]) })),
      themes: arr<Record<string, unknown>>(r["themes"]).slice(0, 20).map((t) => ({ app: str(t["app"]), theme: str(t["theme"]), weight: pick(t["weight"], L, "medium"), detail: str(t["detail"]) })),
      keywords: arr<Record<string, unknown>>(r["keywords"]).filter((k) => str(k["keyword"])).slice(0, 15).map((k) => ({ keyword: str(k["keyword"]), intent: str(k["intent"]), priority: pick(k["priority"], L, "medium"), page: str(k["page"]) })),
      fixes,
      bets: arr<Record<string, unknown>>(r["bets"]).slice(0, 6).map((b) => ({ title: str(b["title"]), target: str(b["target"]), insight: str(b["insight"]), build: str(b["build"]), effort: pick(b["effort"], E, "Medium") })),
    };
  } else if (kind === "playbook") {
    const plays = arr<Record<string, unknown>>(r["plays"]).filter((p) => str(p["name"])).slice(0, 10).map((p) => ({ name: str(p["name"]), segment: str(p["segment"]), lever: str(p["lever"]), channel: str(p["channel"]), owner: str(p["owner"]), rationale: str(p["rationale"]),
      reach_k: num(p["reach_k"], 0, 1e6, 10), conversion_pct: num(p["conversion_pct"], 0, 100, 2), impact: num(p["impact"], 1, 5, 3), effort: num(p["effort"], 1, 5, 3) }));
    size = plays.length;
    out = { plays };
  } else {
    const S = ["backlog", "prioritised", "in_flight", "won", "killed"] as const;
    const experiments = arr<Record<string, unknown>>(r["experiments"]).filter((e) => str(e["title"])).slice(0, 30).map((e, i) => ({
      id: str(e["id"]) || `e${i + 1}`, title: str(e["title"]), segment: str(e["segment"]), channel: str(e["channel"]),
      reach: num(e["reach"], 0, 1e6, 100), impact: num(e["impact"], 0.25, 3, 1), confidence: num(e["confidence"], 0, 100, 50), effort: num(e["effort"], 0.5, 52, 2),
      status: pick(e["status"], S, "backlog"), ...(str(e["result"]) ? { result: str(e["result"]) } : {}) }));
    size = experiments.length;
    out = { experiments };
  }
  if (!size) throw new Error("The AI returned nothing usable for this tool. Try again.");
  return out as KitMap[K];
}
