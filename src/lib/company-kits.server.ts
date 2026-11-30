import { admin, writeCampaignCopy } from "./campaigns.server";
import { normaliseKit, type KitKind, type KitMap } from "./company-kits";

const BRIEFS: Record<KitKind, string> = {
  competitors: `Map this company's real competitors (4-7, named businesses that actually compete for the same customers in its home market; include incumbents and challengers). Reply JSON:
{"competitors":[{"name":"","positioning":"one line","reach":"short qualitative or sourced reach, label estimates","strength":"","weakness":"","threat":"high|medium|low","how_to_win":"the specific promise this company can make to that rival's unhappy users","scores":{"reach":0-10,"product":0-10,"price":0-10,"trust":0-10}}],"takeaways":[{"title":"","text":"2-3 sentences"}]}
Give 3 takeaways. Scores are modelled judgements relative to each other.`,
  marketing: `Audit this company's visible marketing, channel by channel (4-6 channels, e.g. website hero, search, social, app store listing, referral, partnerships — only channels relevant to this business). Judge the craft from what we read; never invent spend or results. Reply JSON:
{"channels":[{"channel":"","observed":"what they appear to run or say there","offer_clarity":1-5,"persona_fit":1-5,"proof":1-5,"cta":1-5,"landing_match":1-5,"verdict":"one sentence","fixes":["specific fix"]}],"plan":[{"priority":"now|next|later","action":"","channel":"","why":"","metric":"how to know it worked"}]}
Give 6-9 plan items.`,
  aso: `Audit this company's app store listings (if it has apps) and website search presence, against 2-3 named rivals. If it has no app, use apps:[] and focus on SEO. Reply JSON:
{"apps":[{"name":"","listing":"store/listing summary","rating":"rating if known else 'unknown'","verdict":""}],"themes":[{"app":"app name from apps","theme":"what users praise or complain about","weight":"high|medium|low","detail":""}],"keywords":[{"keyword":"search term real customers type","intent":"","priority":"high|medium|low","page":"page to build or improve"}],"fixes":[{"area":"ASO|SEO","fix":"","why":"","effort":"Low|Medium|High","horizon":"Now|Next|Later","measure":""}],"bets":[{"title":"feature bet","target":"who","insight":"","build":"","effort":"Low|Medium|High"}]}
10-12 keywords, 8-12 fixes, 3-4 bets. Never invent precise ratings or volumes; say 'unknown'.`,
  playbook: `Build this company's ranked growth playbook: 6-8 plays. Reply JSON:
{"plays":[{"name":"","segment":"who","lever":"what changes","channel":"","owner":"team","reach_k":number (thousands of people reachable per quarter, modelled),"conversion_pct":number,"impact":1-5,"effort":1-5,"rationale":"why this works for this company"}]}
Numbers are modelled estimates consistent with the dashboard.`,
  experiments: `Seed this company's growth experiment backlog: 8-10 specific, testable experiments. Reply JSON:
{"experiments":[{"id":"e1","title":"X vs Y test","segment":"","channel":"","reach":number (thousands per quarter),"impact":0.25|0.5|1|2|3,"confidence":0-100,"effort":person-weeks,"status":"backlog|prioritised"}]}
No results — nothing has run yet.`,
};

/** Generate (or return the saved) kit for one tool, from the company's own dashboard. */
export async function getKit<K extends KitKind>(companyId: string, kind: K, fresh = false): Promise<KitMap[K]> {
  const db = admin();
  const { data: c } = await db.from("companies").select("name, profile").eq("id", companyId).maybeSingle();
  if (!c) throw new Error("This company is not available.");
  const profile = (c.profile ?? {}) as Record<string, unknown>;
  const kits = (profile["tool_kits"] ?? {}) as Record<string, unknown>;
  if (kits[kind] && !fresh) return normaliseKit(kind, kits[kind]);
  const { companyFacts } = await import("./agents.server");
  const { facts } = await companyFacts(companyId);
  const raw = await writeCampaignCopy(
    `${BRIEFS[kind]}\n\nRules: be specific to this company's industry and home market, use real names and terminology, plain English, no preamble. Do not repeat the dashboard text; turn it into decisions.\n\n${facts}`,
    c.name as string,
    `You are a senior growth strategist and analyst working for ${c.name}. You name real competitors and real market facts where they help; you never invent precise figures, and you label estimates. Reply with JSON only.`,
    8000,
  );
  let kit: KitMap[K];
  try { kit = normaliseKit(kind, raw); }
  catch (e) { console.error(`kit ${kind} unusable:`, JSON.stringify(raw).slice(0, 600)); throw e; }
  await saveKit(companyId, kind, kit);
  return kit;
}

export async function saveKit<K extends KitKind>(companyId: string, kind: K, kit: KitMap[K]) {
  const db = admin();
  const { data: c } = await db.from("companies").select("profile").eq("id", companyId).maybeSingle();
  const profile = (c?.profile ?? {}) as Record<string, unknown>;
  const kits = (profile["tool_kits"] ?? {}) as Record<string, unknown>;
  const { error } = await db.from("companies").update({ profile: { ...profile, tool_kits: { ...kits, [kind]: kit } } }).eq("id", companyId);
  if (error) throw new Error("Could not save. Try again.");
}
