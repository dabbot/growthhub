import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Panel } from "@/components/dashboard/Panel";
import { DataBadge } from "@/components/dashboard/DataBadge";
import { cn } from "@/lib/utils";
import { Chips, KitGate, TONE, useKit } from "./use-kit";

export function AsoTool({ title }: { title: string }) {
  const { company } = useKit("aso");
  const [app, setApp] = useState<string | null>(null);
  const [area, setArea] = useState<"all" | "ASO" | "SEO">("all");
  const [done, setDone] = useState<Set<string>>(new Set());
  return (
    <div>
      <PageHeader step="ASO & SEO Audit" title={title} question={`How ${company?.name}'s store listings and search presence compare with rivals, what users are asking for, and the fix list.`} />
      <KitGate kind="aso" label="ASO & SEO audit">
        {(kit) => {
          const current = app ?? kit.apps[0]?.name ?? null;
          const fixes = kit.fixes.filter((f) => area === "all" || f.area === area);
          return (
            <>
              {kit.apps.length ? (
                <Panel title="Store listings" right={<DataBadge kind="modeled" source="From public store pages where available; 'unknown' where not." />}>
                  <div className="grid gap-3 md:grid-cols-3">
                    {kit.apps.map((a) => (
                      <button key={a.name} onClick={() => setApp(a.name)} className={cn("rounded-lg border p-4 text-left", current === a.name ? "border-primary bg-primary/5" : "border-border")}>
                        <p className="text-sm font-semibold">{a.name}</p><p className="tabular mt-1 text-2xl font-semibold">{a.rating}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{a.listing}</p><p className="mt-2 text-sm">{a.verdict}</p>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2">
                    <p className="text-xs text-muted-foreground">What {current}&rsquo;s users talk about</p>
                    {kit.themes.filter((t) => t.app === current).map((t) => (
                      <div key={t.theme} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border border-border p-3"><div className="min-w-0"><p className="text-sm font-medium">{t.theme}</p><p className="text-xs text-muted-foreground">{t.detail}</p></div><span className={cn("h-fit rounded-full border px-2 py-0.5 text-[10px] uppercase", TONE[t.weight])}>{t.weight}</span></div>
                    ))}
                  </div>
                </Panel>
              ) : null}
              <Panel title="Search terms to own" soWhat="Each term names the page that should rank for it.">
                <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2 pr-4">Search term</th><th className="py-2 pr-4">Intent</th><th className="py-2 pr-4">Priority</th><th className="py-2">Page</th></tr></thead>
                  <tbody>{kit.keywords.map((k) => (<tr key={k.keyword} className="border-t border-border"><td className="py-2 pr-4 font-medium">{k.keyword}</td><td className="py-2 pr-4 text-muted-foreground">{k.intent}</td><td className="py-2 pr-4"><span className={cn("rounded-full border px-2 py-0.5 text-[10px] uppercase", TONE[k.priority])}>{k.priority}</span></td><td className="py-2">{k.page}</td></tr>))}</tbody></table></div>
              </Panel>
              <Panel title="Fix list" soWhat="Tick fixes off as your team ships them.">
                <Chips options={["all", "ASO", "SEO"] as const} value={area} onChange={setArea} />
                <div className="mt-3 space-y-2">
                  {fixes.map((f) => (
                    <label key={f.fix} className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border border-border p-3">
                      <input type="checkbox" className="mt-1" checked={done.has(f.fix)} onChange={() => setDone((s) => { const n = new Set(s); if (n.has(f.fix)) n.delete(f.fix); else n.add(f.fix); return n; })} />
                      <div className="min-w-0"><p className={cn("text-sm font-medium", done.has(f.fix) && "line-through text-muted-foreground")}>{f.fix}</p><p className="text-xs text-muted-foreground">{f.area} · {f.horizon} · {f.effort} effort · {f.why}</p><p className="text-xs"><span className="text-primary">Measure:</span> {f.measure}</p></div>
                    </label>
                  ))}
                </div>
              </Panel>
              {kit.bets.length ? (
                <div className="grid gap-3 md:grid-cols-2">{kit.bets.map((b) => (<div key={b.title} className="panel p-4"><p className="text-[10px] uppercase tracking-wider text-primary">Feature bet · {b.effort} effort</p><h3 className="mt-1 text-sm font-semibold">{b.title}</h3><p className="mt-1 text-xs text-muted-foreground">For {b.target}</p><p className="mt-2 text-sm">{b.insight}</p><p className="mt-2 text-sm"><span className="font-medium">Build:</span> {b.build}</p></div>))}</div>
              ) : null}
            </>
          );
        }}
      </KitGate>
    </div>
  );
}
