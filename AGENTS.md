# Project architecture

- Company access excludes demo rows and empty workspaces go to /start; legacy demo modules remain unmounted for upstream comparison. Why: onboarding must never fall back to fictional data.
- Select companies through the shared company-selection helpers. Why: stale saved demo choices must not reopen a demo workspace.
- The canonical SECTIONS list and industrySectionMap preserve all 22 sections, while generated labels and angles adapt each to the business. Why: model omissions must not shrink the dashboard.
- Keep the build driver keyed to company ID and active state, with the RPC callback in a ref. Why: company refreshes must not terminate generation mid-step.
