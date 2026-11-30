/**
 * Builds a company's dashboard from its website and app store listings.
 *
 * Step 1 reads the public pages and asks the AI for a business profile plus a
 * relevant section map, with a final cross-section editorial review.
 * Step 2 generates the sections in small batches. Each call to
 * buildStep does one bounded piece of work, so the browser can drive the build.
 */
import { aiFetch, aiKey } from "./ai.server";
import { admin } from "./campaigns.server";
import { SECTIONS, industrySectionMap, type SectionMapEntry, type SectionContent } from "./sections";
import { isQuantitative, reviewedDashboard, type EditorialSection } from "./dashboard-editorial";

/** AI is rate limited or out of credit: stop for now, resume later. */
export class PauseError extends Error {}

const BATCH_SIZE = 1;
const FETCH_TIMEOUT_MS = 15_000;

/* ----------------------------------------------------------------- reading */

/**
 * Only fetch public http(s) pages. Blocks localhost, private and link-local
 * ranges and internal hostnames so the reader cannot be pointed at the
 * server's own network.
 */
export function assertPublicUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("That is not a valid web address.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http and https links are supported.");
  if (url.username || url.password) throw new Error("Links with a username or password are not supported.");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const blockedName =
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    !host.includes(".");
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  const privateV4 =
    ipv4 &&
    (() => {
      const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
      return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
    })();
  const privateV6 = host.includes(":") && (host === "::1" || host === "::" || /^(fc|fd|fe80)/.test(host) || host.startsWith("::ffff:"));
  if (blockedName || privateV4 || privateV6) throw new Error("That link points to a private address.");
  return url;
}

function stripHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function meta(html: string, name: string) {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*content=["']([^"']*)`, "i");
  return html.match(re)?.[1] ?? "";
}

async function fetchText(raw: string) {
  // Follow redirects by hand so every hop is checked against the private-address rules.
  let url = assertPublicUrl(raw);
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; GrowthDashboardBot/1.0)", "Accept-Language": "en" },
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      url = assertPublicUrl(new URL(next, url).toString());
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.text()).slice(0, 600_000);
  }
  throw new Error("Too many redirects.");
}

type CompanyRow = {
  id: string;
  name: string;
  country: string;
  website_url: string | null;
  play_url: string | null;
  appstore_url: string | null;
  competitors_hint: string | null;
  description_hint: string | null;
  build_status: string;
  section_map: SectionMapEntry[];
  profile: Profile & { _source?: string };
  created_email: string | null;
};

export async function readPublicPages(c: Pick<CompanyRow, "website_url" | "play_url" | "appstore_url" | "description_hint" | "country">) {
  const parts: string[] = [];
  if (c.website_url) {
    try {
      const html = await fetchText(c.website_url);
      const title = html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "";
      parts.push(
        `## Website ${c.website_url}\nTitle: ${title}\nDescription: ${meta(html, "description") || meta(html, "og:description")}\nText: ${stripHtml(html).slice(0, 6000)}`,
      );
    } catch (e) {
      parts.push(`## Website ${c.website_url}\n(Could not read: ${(e as Error).message})`);
    }
  }
  if (c.appstore_url) {
    const id = c.appstore_url.match(/id(\d+)/)?.[1];
    if (id) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${id}`, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
        const j = (await res.json()) as { results?: Record<string, unknown>[] };
        const r = j.results?.[0];
        if (r) {
          parts.push(
            `## App Store\nName: ${r["trackName"]}\nSeller: ${r["sellerName"]}\nGenre: ${r["primaryGenreName"]}\nRating: ${r["averageUserRating"]} from ${r["userRatingCount"]} ratings\nPrice: ${r["formattedPrice"]}\nDescription: ${String(r["description"] ?? "").slice(0, 3000)}`,
          );
        }
      } catch {
        /* the rest of the read still goes ahead */
      }
    }
  }
  if (c.play_url) {
    try {
      const html = await fetchText(c.play_url);
      const rating = html.match(/"starRating"[^0-9]*([0-9.]+)/)?.[1] ?? html.match(/([0-9]\.[0-9])\s*star/i)?.[1] ?? "";
      const installs = html.match(/([0-9.,]+[KMB]?\+)\s*<\/div><div[^>]*>Downloads/i)?.[1] ?? "";
      parts.push(
        `## Google Play\nTitle: ${meta(html, "og:title")}\nDescription: ${meta(html, "description")}\nRating: ${rating}\nDownloads: ${installs}\nText: ${stripHtml(html).slice(0, 3000)}`,
      );
    } catch (e) {
      parts.push(`## Google Play\n(Could not read: ${(e as Error).message})`);
    }
  }
  if (c.description_hint) parts.push(`## Description from the team\n${c.description_hint}`);
  return parts.join("\n\n").slice(0, 16000);
}

/* ---------------------------------------------------------------------- AI */

async function aiJson<T>(instructions: string, input: string, name: string, schema: object): Promise<T> {
  if (!aiKey()) throw new PauseError("AI is not configured. Set AI_API_KEY and resume the build.");
  const res = await aiFetch("/responses", {
      instructions,
      input,
      reasoning: { effort: "low" },
      store: false,
      text: { format: { type: "json_schema", name, schema, strict: true } },
    });
  if (!res.ok) {
    const body = await res.text();
    console.error(`builder AI [${res.status}]: ${body.slice(0, 500)}`);
    if (res.status === 401 || res.status === 403) throw new PauseError("The AI service refused the request. Resume the build to try again.");
    if (res.status === 402) throw new PauseError("The AI account is out of credit.");
    if (res.status === 429) throw new PauseError("The AI is rate limited. Resume in a minute.");
    throw new Error(`AI request failed [${res.status}]`);
  }
  const json = (await res.json()) as {
    output_text?: string;
    output?: { type?: string; content?: { type?: string; text?: string }[] }[];
  };
  const text =
    json.output_text ??
    (json.output ?? [])
      .flatMap((o) => o.content ?? [])
      .filter((p) => p.type === "output_text")
      .map((p) => p.text ?? "")
      .join("");
  if (!text) throw new Error("The AI returned an empty answer.");
  return JSON.parse(text) as T;
}

const str = { type: "string" };

const PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["name", "sector", "one_liner", "business_model", "customer", "geography", "revenue_model", "north_star_metric", "competitors", "incumbent", "sections"],
  properties: {
    name: str,
    sector: str,
    one_liner: str,
    business_model: str,
    customer: str,
    geography: str,
    revenue_model: str,
    north_star_metric: str,
    competitors: { type: "array", items: str },
    incumbent: str,
    sections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["key", "label", "include", "angle"],
        properties: {
          key: { type: "string", enum: SECTIONS.map((s) => s.key) },
          label: str,
          include: { type: "boolean" },
          angle: str,
        },
      },
    },
  },
};

const SECTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "headline", "summary", "metrics", "table", "bullets", "why_it_matters"],
  properties: {
    title: str,
    headline: str,
    summary: str,
    metrics: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "value", "badge", "note"],
        properties: { label: str, value: str, badge: { type: "string", enum: ["reported", "derived", "modelled"] }, note: str },
      },
    },
    table: {
      type: "object",
      additionalProperties: false,
      required: ["title", "columns", "rows"],
      properties: { title: str, columns: { type: "array", items: str }, rows: { type: "array", items: { type: "array", items: str } } },
    },
    bullets: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["title", "detail"], properties: { title: str, detail: str } },
    },
    why_it_matters: str,
  },
};

export type Profile = {
  name: string;
  sector: string;
  one_liner: string;
  business_model: string;
  customer: string;
  geography: string;
  revenue_model: string;
  north_star_metric: string;
  competitors: string[];
  incumbent: string;
  sections: SectionMapEntry[];
};

async function buildProfile(c: CompanyRow) {
  const source = await readPublicPages(c);
  const list = SECTIONS.map((s) => `- ${s.key}: "${s.label}" — ${s.intent}`).join("\n");
  const profile = await aiJson<Profile>(
    `You are a senior growth strategist. Understand this business and adapt EVERY analysis section in the candidate catalogue to it: market, opportunity, issuers (industry landscape), universe (customer personas), overlap, competitors, platforms, marketing, aso, playbook, allocator, unit-economics, cross-sell, experiments, campaigns, calendar, agents and sources are always built — give each include:true, an industry-specific label and a narrowly scoped angle naming its own distinct decision, evidence and deliverable so no two overlap (e.g. market sizes the audience, opportunity the headroom, playbook the plays, experiments the tests, campaigns the ads, calendar the timing). Only story, ask, variance and upload are optional: include them only if they would add something new. Evidence limitations can live in sources. Website-only businesses may get a website SEO/conversion audit. Facts like advertised starting rates belong in the offer/trust audit, not every section's metrics. Do not mistake an advertised borrower interest rate for platform revenue or market size. Use only actual industry terminology. Include an overview under key market if it adds value. Write in plain English for the company's home market.`,
    `Company name given: ${c.name}\nMain country: ${c.country}\nCompetitors the team named: ${c.competitors_hint || "none"}\n\nSections:\n${list}\n\nWhat we read:\n${source}`,
    "business_profile",
    PROFILE_SCHEMA,
  );
  return { profile, source };
}

async function buildSection(c: CompanyRow, key: string, previous: EditorialSection[]) {
  const def = SECTIONS.find((s) => s.key === key);
  if (!def) throw new Error("Unknown dashboard section.");
  const map = c.section_map.find((s) => s.key === key);
  const { sections: _sections, _source, ...profile } = c.profile;
  const ask = (extra: string) => aiJson<SectionContent>(
    extra + `You build one section of a growth dashboard for a specific company. Be concrete and quantitative. Rules:
- 3-6 metrics, each a real number with units (counts, ₹/$ amounts, %, multiples) — never "unknown", "TBD" or a definition. Where the source lacks a number, give your best estimate from well-known public industry data and reasonable assumptions. Badge each: "reported" if it appears in the source data or is a well-known public fact; "derived" if calculated from reported numbers; otherwise "modelled". Put the source or assumption in note.
- A table with 4-10 rows of concrete figures, names or estimates that make the section actionable (e.g. segments with sizes, channels with costs, rivals with scale). Never write a methodology, framework or list of evidence still needed — do the estimate instead and label it modelled.
- 3-6 bullets: concrete, named actions or insights with numbers where possible.
- Never use the website's advertised starting rate as filler in market, experiments or channel analysis.
- Concrete actions or insights not already covered by other sections. Reference another section briefly instead of copying its figures, caveats, recommendations or table.
- Treat previously covered metrics and themes below as owned by those sections. This section must add a genuinely different decision, analysis and deliverable.
- why_it_matters: one plain-language sentence for a busy executive.
- Set title to the supplied industry-specific section label. All metrics, table columns, rows and actions must fit this company's industry and business model. Adapt the general intent using the company angle; never reuse fictional demo companies or cardholder assumptions for unrelated industries.
- Use the currency and units of the company's home market. No preamble.`,
    `Company profile: ${JSON.stringify(profile)}\n\nSection: ${map?.label ?? def.label}\nCandidate intent (adapt, do not force): ${def.intent}\nDistinct scope: ${map?.angle ?? ""}\n\nAlready covered, do not repeat:\n${JSON.stringify(previous.map((s) => ({ key: s.key, headline: s.content.headline, summary: s.content.summary, metrics: s.content.metrics, actions: s.content.bullets.map((b) => b.title) })))}\n\nWhat we read:\n${(_source ?? "").slice(0, 8000)}`,
    "dashboard_section",
    SECTION_SCHEMA,
  );
  const first = await ask("");
  if (isQuantitative(first)) return first;
  return ask("Your previous answer had too few real numbers. Give actual numeric estimates, not definitions or unknowns. ");
}

/** Reassess the actual drafts, not just their labels, as one coherent dashboard. */
async function editDashboard(c: CompanyRow) {
  const sb = admin();
  const { data: rows, error } = await sb.from("company_sections").select("section_key, content").eq("company_id", c.id).eq("status", "ready").limit(SECTIONS.length);
  if (error || !rows?.length) throw new Error("No completed sections are available for review. Rebuild the dashboard to try again.");
  const drafts: EditorialSection[] = rows.map((row) => ({ key: row.section_key, content: row.content as SectionContent }));
  const review = await aiJson<{ sections: EditorialSection[] }>(
    `You are the final editor of a company growth dashboard. Review ALL drafts together and return EVERY draft analysis section, rewritten so each has a distinct purpose and its own depth; never remove an analysis section. Only the optional meta sections story, ask, variance and upload may be removed, when they merely restate the dashboard. Where sections overlap, keep the shared material in the strongest home and give the other section its own distinct angle instead of deleting it. Preserve useful evidence and explicit assumptions, never fabricate new reported facts. Rewrite retained content for distinct purpose, not just different wording. Every advertised fact or rate (e.g. an advertised starting interest rate) should have ONE primary home, normally the offer/trust audit; remove its repeated appearances from unrelated metrics, headlines, tables, summaries and caveats. Repeat a number only when essential to a genuinely different calculation, and explain why. Keep every section quantitative: each must keep 3-6 numeric metrics and a table of concrete figures; never replace estimates with methodology or 'unknown'. Keep source provenance and reported/derived/modelled badges honest. Return only keys from the drafts; use industry-specific titles. Maintain useful decision-making depth rather than merely shortening everything.`,
    `Company: ${c.name}\nProfile: ${JSON.stringify(c.profile)}\n\nDrafts:\n${JSON.stringify(drafts)}`,
    "dashboard_editorial_review",
    { type: "object", additionalProperties: false, required: ["sections"], properties: { sections: { type: "array", items: { type: "object", additionalProperties: false, required: ["key", "content"], properties: { key: { type: "string", enum: drafts.map((draft) => draft.key) }, content: SECTION_SCHEMA } } } } },
  );
  const curated = reviewedDashboard(drafts, review.sections, c.section_map, c.profile.sector);
  const newMap = curated.map.map((entry) => ({ ...entry, label: curated.sections.find((s) => s.key === entry.key)?.content.title || entry.label }));
  const { error: saveError } = await sb.from("company_sections").upsert(curated.sections.map((section) => ({ company_id: c.id, section_key: section.key, status: "ready", content: section.content, error: null, generated_at: new Date().toISOString() })), { onConflict: "company_id,section_key" });
  if (saveError) throw new Error("Could not save the editorial review. Resume to try again.");
  const removed = c.section_map.filter((entry) => !newMap.some((selected) => selected.key === entry.key)).map((entry) => entry.key);
  const { error: mapError } = await sb.from("companies").update({ section_map: newMap, profile: { ...c.profile, sections: newMap }, build_status: "ready", build_step: "Done", build_error: null }).eq("id", c.id);
  if (mapError) throw new Error("Could not save the selected sections. Resume to try again.");
  if (removed.length) await sb.from("company_sections").delete().eq("company_id", c.id).in("section_key", removed);
}

/* ------------------------------------------------------------------- build */

/** Runs one bounded build step for a company. Safe to call repeatedly; a lease prevents parallel runs. */
export async function buildStep(companyId: string) {
  const sb = admin();
  const now = new Date();
  const { data: locked } = await sb
    .from("companies")
    .update({ build_lock_until: new Date(now.getTime() + 5 * 60_000).toISOString() })
    .eq("id", companyId)
    .eq("status", "approved")
    .eq("demo", false)
    .in("build_status", ["queued", "building"])
    .or(`build_lock_until.is.null,build_lock_until.lt.${now.toISOString()}`)
    .select("*")
    .maybeSingle();
  if (!locked) return;
  const c = locked as CompanyRow;
  try {
    if (c.build_status === "queued") {
      await sb.from("companies").update({ build_step: "Reading your website and app store listings" }).eq("id", companyId);
      const { profile, source } = await buildProfile(c);
      const map = industrySectionMap(profile.sections, profile.sector);
      if (!map.length) throw new Error("Not enough evidence for a useful dashboard. Add more business details and rebuild.");
      await sb.from("company_sections").delete().eq("company_id", companyId);
      await sb
        .from("company_sections")
        .insert(map.map((m) => ({ company_id: companyId, section_key: m.key, status: "pending" })));
      await sb
        .from("companies")
        .update({
          profile: { ...profile, sections: map, _source: source },
          section_map: map,
          sector: profile.sector,
          name: c.name || profile.name,
          build_status: "building",
          build_step: "Business understood, building sections",
          build_error: null,
        })
        .eq("id", companyId);
      return;
    }

    const { data: batch } = await sb
      .from("company_sections")
      .select("section_key")
      .eq("company_id", companyId)
      .eq("status", "pending")
      .limit(BATCH_SIZE);
    if (!batch?.length) {
      await sb.from("companies").update({ build_step: "Reviewing relevance and removing repetition" }).eq("id", companyId);
      await editDashboard(c);
      await notifyReady(c);
      return;
    }
    const labels = batch.map((n) => c.section_map.find((s) => s.key === n.section_key)?.label ?? n.section_key);
    await sb.from("companies").update({ build_step: `Building ${labels.join(", ")}` }).eq("id", companyId);
    let pause: PauseError | null = null;
    const { data: completed } = await sb.from("company_sections").select("section_key, content").eq("company_id", companyId).eq("status", "ready").limit(SECTIONS.length);
    const previous: EditorialSection[] = (completed ?? []).map((row) => ({ key: row.section_key, content: row.content as SectionContent }));
    await Promise.all(
      batch.map(async (n) => {
        try {
          const content = await buildSection(c, n.section_key, previous);
          await sb
            .from("company_sections")
            .update({ status: "ready", content, error: null, generated_at: new Date().toISOString() })
            .eq("company_id", companyId)
            .eq("section_key", n.section_key);
        } catch (e) {
          if (e instanceof PauseError) {
            pause = e;
            return;
          }
          await sb
            .from("company_sections")
            .update({ status: "failed", error: (e as Error).message })
            .eq("company_id", companyId)
            .eq("section_key", n.section_key);
        }
      }),
    );
    if (pause) throw pause;
  } catch (e) {
    await sb
      .from("companies")
      .update({ build_status: e instanceof PauseError ? "paused" : "failed", build_error: (e as Error).message })
      .eq("id", companyId);
  } finally {
    await sb.from("companies").update({ build_lock_until: null }).eq("id", companyId);
  }
}

async function notifyReady(c: CompanyRow) {
  if (!c.created_email) return;
  try {
    const { sendTemplateEmail } = await import("./email-templates/send-email");
    await sendTemplateEmail("company-status", c.created_email, { templateData: { company: c.name, status: "ready" } });
  } catch (e) {
    console.error("ready email failed", e);
  }
}
