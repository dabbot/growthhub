import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, X, Plus, Plug } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company";
import { useOnboardingTransition } from "@/lib/use-onboarding-transition";
import { logPageView } from "@/lib/page-views.functions";
import { selectedSections } from "@/lib/sections";
import { Button } from "@/components/ui/button";
import { GenericDashboard } from "./GenericDashboard";
import { CompetitorsTool } from "@/components/tools/CompetitorsTool";
import { MarketingTool } from "@/components/tools/MarketingTool";
import { AsoTool } from "@/components/tools/AsoTool";
import { PlaybookTool } from "@/components/tools/PlaybookTool";
import { ExperimentsTool } from "@/components/tools/ExperimentsTool";

/** Core sections that are interactive tools built on the company's own data (not the AI text view). */
const TOOLS: Record<string, { key: string; label: string; C: (p: { title: string }) => ReactNode }> = {
  "/competitors": { key: "competitors", label: "Competitors", C: CompetitorsTool },
  "/marketing": { key: "marketing", label: "Marketing Audit", C: MarketingTool },
  "/aso": { key: "aso", label: "ASO & SEO Audit", C: AsoTool },
  "/playbook": { key: "playbook", label: "Growth Playbook", C: PlaybookTool },
  "/experiments": { key: "experiments", label: "Growth Experiments", C: ExperimentsTool },
};
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

const OWN_PAGES = ["/start", "/admin", "/connectors", "/agents", "/campaigns"];

export function AppShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const { current, companies, isAdmin, selectCompany } = useCompany();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useOnboardingTransition(current?.id ?? null, pathname, () => { void navigate({ to: "/", replace: true }); });
  useEffect(() => {
    if (current) void logPageView({ data: { path: pathname, company: current.slug } }).catch(() => {});
  }, [pathname, current?.slug]);

  if (!current) {
    return (
      <div className="min-h-screen bg-background">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <p className="font-display text-lg font-semibold">GrowthHub</p>
          <div className="flex items-center gap-3"><ThemeToggle /><SignOutRow /></div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
          {pathname === "/start" ? children : <Navigate to="/start" replace />}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside className={cn("fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar transition-transform lg:static lg:translate-x-0", navOpen ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex items-center justify-between px-5 py-6">
          <p className="font-display text-lg font-semibold">GrowthHub</p>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Close navigation" onClick={() => setNavOpen(false)}><X className="size-4" /></Button>
        </div>
        <div className="px-5 pb-5">
          <label htmlFor="company-select" className="text-xs text-muted-foreground">Company</label>
          <select id="company-select" value={current.id} onChange={(e) => { selectCompany(e.target.value); void navigate({ to: "/" }); }} className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground">
            {companies.map((company) => <option key={company.id} value={company.id}>{company.name}{company.sector ? ` · ${company.sector}` : ""}</option>)}
          </select>
          <Button variant="outline" size="sm" className="mt-3 w-full" asChild><Link to="/start" onClick={() => setNavOpen(false)}><Plus className="size-4" />Add your company</Link></Button>
        </div>
        <nav aria-label="Dashboard sections" className="flex-1 space-y-1 px-3 pb-5">
          {selectedSections(current.section_map).map((section, index) => (
            <Link key={section.key} to={section.path} onClick={() => setNavOpen(false)} activeOptions={{ exact: section.path === "/" }} activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground border-primary/50" }} inactiveProps={{ className: "border-transparent text-muted-foreground" }} className="flex items-start gap-3 rounded-lg border-l-2 px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <span className="tabular shrink-0 text-[10px] leading-5 text-primary">{index + 1}</span>
              <span className="min-w-0 break-words">{current.section_map.find((entry) => entry.key === section.key)?.label || section.label}</span>
            </Link>
          ))}
          {isAdmin ? <Button variant="ghost" className="w-full justify-start" asChild><Link to="/admin" onClick={() => setNavOpen(false)}>Admin</Link></Button> : null}
        </nav>
      </aside>
      {navOpen ? <Button variant="ghost" aria-label="Dismiss navigation" className="fixed inset-0 z-30 h-full w-full rounded-none bg-background/70 lg:hidden" onClick={() => setNavOpen(false)} /> : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-end gap-3 border-b border-border px-4 py-3 sm:px-6">
          <Button variant="ghost" size="icon" className="mr-auto lg:hidden" aria-label="Open navigation" onClick={() => setNavOpen(true)}><Menu className="size-4" /></Button>
          <Button variant="outline" size="sm" asChild><Link to="/connectors"><Plug className="size-4" />Data Connectors</Link></Button>
          <ThemeToggle /><SignOutRow />
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{OWN_PAGES.includes(pathname) ? children : TOOLS[pathname] ? (() => { const t = TOOLS[pathname]!; return <t.C title={current.section_map.find((e) => e.key === t.key)?.label || t.label} />; })() : <GenericDashboard />}</main>
      </div>
    </div>
  );
}

function SignOutRow() {
  const [email, setEmail] = useState<string | null>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
  }, []);

  if (!email) return null;

  return (
    <div className="flex items-center gap-3">
      <p className="max-w-[16rem] truncate text-xs text-muted-foreground">{email}</p>
      <Button variant="outline" size="sm"
        onClick={async () => {
          await qc.cancelQueries();
          qc.clear();
          await supabase.auth.signOut();
          void navigate({ to: "/", replace: true });
        }}
        className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
      >
        Sign out
      </Button>
    </div>
  );
}
