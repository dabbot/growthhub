# Project architecture

- Company access excludes demo rows and empty workspaces go to /start; legacy demo modules remain unmounted for upstream comparison. Why: onboarding must never fall back to fictional data.
- Select companies through the shared company-selection helpers. Why: stale saved demo choices must not reopen a demo workspace.
- Keep the build driver keyed to company ID and active state, with the RPC callback in a ref. Why: company refreshes must not terminate generation mid-step.
- Every candidate except OPTIONAL_SECTION_KEYS (story/ask/variance/upload) is always built and never removed by the editorial review; CORE_SECTION_KEYS mark the interactive tools. Why: ASO, marketing audit, agents etc. are the product's USP.
- Keep SECTIONS as an upstream-compatible candidate catalogue; industrySectionMap and navigation honour the selected map rather than filling omitted candidates. Why: selection and rendering must agree.
- Review all generated sections together before marking a build ready; validate the review before replacing saved drafts. Why: independent section generation cannot detect cross-section repetition, and failed reviews must preserve content.
- After adding a company, navigate only once CompanyProvider exposes the saved company ID. Why: query refresh completion can precede React's context commit and trigger the empty-workspace redirect.
- The persistent AppShell owns empty-to-first-company navigation through useOnboardingTransition. Why: switching from the empty shell to the full shell remounts the onboarding form and loses its local submission state.
- Growth Agents (/agents) run against the selected onboarded company: agent rows are keyed by company UUID, access checked via company_members, and facts come from that company's profile and built sections. Why: the upstream agents were wired only to the fictional Acme demo.
- Run Campaigns: audiences/plays are generated per company and cached in companies.profile.campaign_kit; generated_campaigns rows carry company_id and every campaign server fn checks requireCompanyMember. Why: demo personas/plays were Acme-only and campaigns were listed across all companies.
- Competitors, Marketing Audit, ASO & SEO, Playbook and Experiments render src/components/tools/* (AppShell TOOLS map) from per-company kits in companies.profile.tool_kits, normalised by normaliseKit; only experiments are user-edited (saveExperiments). Legacy demo pages stay unmounted. Why: interactive tools must use the company's own data, never Acme constants.
- Kit generation uses a neutral analyst system prompt, not the campaign writer's "never name a competitor" prompt. Why: that rule made the competitor kit empty.
- AI calls go through `aiFetch` in `src/lib/ai.server.ts` (any OpenAI-compatible provider via AI_BASE_URL). Why: one place owns provider settings.
