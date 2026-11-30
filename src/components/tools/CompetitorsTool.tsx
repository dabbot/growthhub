import { useState } from "react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Panel } from "@/components/dashboard/Panel";
import { DataBadge } from "@/components/dashboard/DataBadge";
import { cn } from "@/lib/utils";
import { Chips, KitGate, TONE, useKit } from "./use-kit";

const DIMS = ["reach", "product", "price", "trust"] as const;

export function CompetitorsTool({ title }: { title: string }) {
  const { company } = useKit("competitors");
  const [dim, setDim] = useState<(typeof DIMS)[number]>("reach");
  const [threat, setThreat] = useState<"all" | "high" | "medium" | "low">("all");
  return (
    <div>
      <PageHeader step="Competitors" title={title} question={`Who ${company?.name} really competes with, where each rival is weak, and the promise that wins their customers.`} />
      <KitGate kind="competitors" label="competitor map">
        {(kit) => {
          const sorted = [...kit.competitors].sort((a, b) => b.scores[dim] - a.scores[dim]);
          const shown = kit.competitors.filter((c) => threat === "all" || c.threat === threat);
          return (
            <>
              <Panel title="How they compare" right={<DataBadge kind="modeled" source="Relative 0-10 judgements from public pages; not measured data." />} soWhat="Switch the lens: the rival that leads on reach is rarely the one that leads on trust or price.">
                <Chips options={DIMS} value={dim} onChange={setDim} />
                <div className="mt-4 space-y-2">
                  {sorted.map((c) => (
                    <div key={c.name} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_2rem] items-center gap-3">
                      <p className="truncate text-sm">{c.name}</p>
                      <div className="h-2 rounded bg-surface-2"><div className="h-full rounded bg-primary" style={{ width: `${c.scores[dim] * 10}%` }} /></div>
                      <span className="tabular text-xs text-muted-foreground">{c.scores[dim]}</span>
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel title="Threat board" soWhat="Each card ends with the specific promise that pulls that rival's customers over.">
                <Chips options={["all", "high", "medium", "low"] as const} value={threat} onChange={setThreat} />
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {shown.map((c) => (
                    <article key={c.name} className="rounded-lg border border-border p-4">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                        <div className="min-w-0"><h3 className="truncate text-sm font-semibold">{c.name}</h3><p className="text-xs text-muted-foreground">{c.positioning}</p></div>
                        <span className={cn("rounded-full border px-2 py-0.5 text-[10px] uppercase", TONE[c.threat])}>{c.threat} threat</span>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">Reach: {c.reach}</p>
                      <p className="mt-2 text-sm"><span className="text-reported">Strength:</span> {c.strength}</p>
                      <p className="mt-1 text-sm"><span className="text-destructive">Weakness:</span> {c.weakness}</p>
                      <p className="mt-3 rounded-md bg-primary/10 p-2 text-sm"><span className="font-medium text-primary">How to win them: </span>{c.how_to_win}</p>
                    </article>
                  ))}
                </div>
              </Panel>
              {kit.takeaways.length ? (
                <div className="grid gap-3 md:grid-cols-3">
                  {kit.takeaways.map((t) => (<div key={t.title} className="panel p-4"><h3 className="text-sm font-semibold">{t.title}</h3><p className="mt-2 text-sm text-muted-foreground">{t.text}</p></div>))}
                </div>
              ) : null}
            </>
          );
        }}
      </KitGate>
    </div>
  );
}
