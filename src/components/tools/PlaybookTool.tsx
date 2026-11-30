import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Panel } from "@/components/dashboard/Panel";
import { DataBadge } from "@/components/dashboard/DataBadge";
import { KitGate, Chips, useKit } from "./use-kit";

const SORTS = ["Expected customers", "Impact ÷ effort"] as const;

export function PlaybookTool({ title }: { title: string }) {
  const { company } = useKit("playbook");
  const [sort, setSort] = useState<(typeof SORTS)[number]>("Expected customers");
  const [conv, setConv] = useState(100);
  return (
    <div>
      <PageHeader step="Growth Playbook" title={title} question={`${company?.name}'s growth plays, ranked. Move the conversion assumption to see how the ranking and totals change.`} />
      <KitGate kind="playbook" label="growth playbook">
        {(kit) => {
          const expected = (p: (typeof kit.plays)[number]) => p.reach_k * 1000 * (p.conversion_pct / 100) * (conv / 100);
          const plays = [...kit.plays].sort((a, b) => (sort === SORTS[0] ? expected(b) - expected(a) : b.impact / b.effort - a.impact / a.effort));
          const total = kit.plays.reduce((s, p) => s + expected(p), 0);
          const max = Math.max(...plays.map(expected), 1);
          return (
            <Panel title="Ranked plays" right={<DataBadge kind="modeled" source="Reach and conversion are modelled estimates; adjust with the slider." />} soWhat={`Together these plays model about ${Math.round(total).toLocaleString()} new customers a quarter at your conversion assumption.`}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Chips options={SORTS} value={sort} onChange={setSort} />
                <label className="flex items-center gap-3 text-xs text-muted-foreground">Conversion vs. estimate <input type="range" min={25} max={200} step={5} value={conv} onChange={(e) => setConv(Number(e.target.value))} aria-label="Conversion assumption" /><span className="tabular w-10 text-foreground">{conv}%</span></label>
              </div>
              <ol className="mt-4 space-y-3">
                {plays.map((p, i) => (
                  <li key={p.name} className="rounded-lg border border-border p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div className="min-w-0"><p className="text-sm font-semibold"><span className="tabular mr-2 text-primary">{i + 1}</span>{p.name}</p><p className="text-xs text-muted-foreground">{p.segment} · {p.channel} · owner {p.owner}</p></div>
                      <div className="text-right"><p className="tabular text-lg font-semibold">{Math.round(expected(p)).toLocaleString()}</p><p className="text-[10px] text-muted-foreground">customers / qtr</p></div>
                    </div>
                    <div className="mt-2 h-1.5 rounded bg-surface-2"><div className="h-full rounded bg-primary" style={{ width: `${(expected(p) / max) * 100}%` }} /></div>
                    <p className="mt-2 text-sm"><span className="font-medium">Lever:</span> {p.lever}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{p.rationale} · reach {p.reach_k.toLocaleString()}k · {p.conversion_pct}% conv · impact {p.impact}/5 · effort {p.effort}/5</p>
                  </li>
                ))}
              </ol>
            </Panel>
          );
        }}
      </KitGate>
    </div>
  );
}
