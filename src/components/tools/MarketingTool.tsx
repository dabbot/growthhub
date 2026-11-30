import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Panel } from "@/components/dashboard/Panel";
import { DataBadge } from "@/components/dashboard/DataBadge";
import { cn } from "@/lib/utils";
import { KitGate, Score, useKit } from "./use-kit";

const DIMS = [["offer_clarity", "Offer clarity"], ["persona_fit", "Persona fit"], ["proof", "Proof"], ["cta", "Call to action"], ["landing_match", "Landing match"]] as const;
const PRI = { now: "border-primary/50 bg-primary/10 text-primary", next: "border-derived/40 bg-derived/10 text-derived", later: "border-border bg-surface-2 text-muted-foreground" } as const;

export function MarketingTool({ title }: { title: string }) {
  const { company } = useKit("marketing");
  const [open, setOpen] = useState(0);
  return (
    <div>
      <PageHeader step="Marketing Audit" title={title} question={`What ${company?.name} is putting in front of customers on each channel, how good the craft is, and what to fix first.`} />
      <KitGate kind="marketing" label="marketing audit">
        {(kit) => {
          const avg = (c: (typeof kit.channels)[number]) => DIMS.reduce((s, [k]) => s + c[k], 0) / DIMS.length;
          const ranked = [...kit.channels].sort((a, b) => avg(a) - avg(b));
          const ch = kit.channels[open] ?? kit.channels[0]!;
          const dims = DIMS.map(([k, l]) => ({ l, v: kit.channels.reduce((s, c) => s + c[k], 0) / kit.channels.length })).sort((a, b) => a.v - b.v);
          return (
            <>
              <div className="rounded-lg border border-modeled/30 bg-modeled/10 px-4 py-3 text-xs text-muted-foreground"><span className="font-medium text-modeled">Read this first. </span>This is a craft critique of what is publicly visible. There is no spend, reach or conversion data here; connect your ad accounts under Data Connectors for results.</div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="panel px-5 py-4"><p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Channels audited</p><p className="tabular mt-3 text-3xl font-semibold">{kit.channels.length}</p></div>
                <div className="panel px-5 py-4"><p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Weakest channel</p><p className="mt-3 truncate text-lg font-semibold">{ranked[0]?.channel}</p></div>
                <div className="panel px-5 py-4"><p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Weakest craft area</p><p className="mt-3 text-lg font-semibold">{dims[0]?.l}</p><p className="tabular text-xs text-muted-foreground">avg {dims[0]?.v.toFixed(1)} / 5</p></div>
              </div>
              <Panel title="Channel scorecard" right={<DataBadge kind="modeled" source="Scored 1-5 from public pages and listings." />} soWhat="Pick a channel to see what is running there, the verdict and the fixes.">
                <div className="flex flex-wrap gap-1.5">
                  {kit.channels.map((c, i) => (<button key={c.channel} onClick={() => setOpen(i)} className={cn("rounded-full border px-3 py-1 text-xs", i === open ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground")}>{c.channel} · {avg(c).toFixed(1)}</button>))}
                </div>
                <div className="mt-4 grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">{DIMS.map(([k, l]) => (<div key={k} className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-2"><span className="text-xs">{l}</span><Score value={ch[k]} /></div>))}</div>
                  <div>
                    <p className="text-xs text-muted-foreground">What we saw</p><p className="text-sm">{ch.observed}</p>
                    <p className="mt-3 text-sm font-medium">{ch.verdict}</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{ch.fixes.map((f) => <li key={f}>{f}</li>)}</ul>
                  </div>
                </div>
              </Panel>
              <Panel title="Fix plan" soWhat="Do the 'now' items this sprint; each has the metric that proves it worked.">
                <div className="grid gap-3 md:grid-cols-3">
                  {(["now", "next", "later"] as const).map((p) => (
                    <div key={p} className="space-y-2">
                      <p className={cn("inline-block rounded-full border px-2 py-0.5 text-[10px] uppercase", PRI[p])}>{p}</p>
                      {kit.plan.filter((x) => x.priority === p).map((x) => (
                        <div key={x.action} className="rounded-lg border border-border p-3"><p className="text-sm font-medium">{x.action}</p><p className="mt-1 text-xs text-muted-foreground">{x.channel} · {x.why}</p><p className="mt-1 text-xs"><span className="text-primary">Measure:</span> {x.metric}</p></div>
                      ))}
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          );
        }}
      </KitGate>
    </div>
  );
}
