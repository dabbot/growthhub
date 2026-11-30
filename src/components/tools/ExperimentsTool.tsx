import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Panel } from "@/components/dashboard/Panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveExperiments } from "@/lib/company-kits.functions";
import { rice, type ExpStatus, type ExperimentsKit, type KitExperiment } from "@/lib/company-kits";
import { KitGate, useKit } from "./use-kit";

const COLS: { key: ExpStatus; label: string }[] = [
  { key: "backlog", label: "Ideas" }, { key: "prioritised", label: "Up next" }, { key: "in_flight", label: "Running" }, { key: "won", label: "Won" }, { key: "killed", label: "Killed" },
];

export function ExperimentsTool({ title }: { title: string }) {
  const { company } = useKit("experiments");
  return (
    <div>
      <PageHeader step="Growth Experiments" title={title} question={`${company?.name}'s experiment backlog, scored by RICE. Move tests across the board as they run; changes are saved for your whole team.`} />
      <KitGate kind="experiments" label="experiment backlog">{(kit) => <Board kit={kit} />}</KitGate>
    </div>
  );
}

function Board({ kit }: { kit: ExperimentsKit }) {
  const { companyId } = useKit("experiments");
  const save = useServerFn(saveExperiments);
  const qc = useQueryClient();
  const [err, setErr] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const items = kit.experiments;
  const commit = async (next: KitExperiment[]) => {
    const prev = kit;
    qc.setQueryData(["kit", "experiments", companyId], { experiments: next });
    setErr(null);
    try { await save({ data: { companyId, experiments: next } }); }
    catch (e) { qc.setQueryData(["kit", "experiments", companyId], prev); setErr(e instanceof Error ? e.message : "Could not save."); }
  };
  const move = (id: string, status: ExpStatus) => void commit(items.map((e) => (e.id === id ? { ...e, status } : e)));
  return (
    <Panel title="Board" soWhat="Highest RICE score first in each column. Run 'Up next' before anything new.">
      {err ? <p role="alert" className="mb-3 text-sm text-destructive">{err}</p> : null}
      <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; void commit([...items, { id: `u${Date.now().toString(36)}`, title: title.trim(), segment: "", channel: "", reach: 100, impact: 1, confidence: 50, effort: 2, status: "backlog" }]); setTitle(""); }}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add an experiment idea" aria-label="New experiment" />
        <Button type="submit">Add</Button>
      </form>
      <div className="grid gap-3 lg:grid-cols-5">
        {COLS.map((c) => (
          <div key={c.key} className="min-w-0 rounded-lg bg-surface-2/50 p-2">
            <p className="px-1 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.label} · {items.filter((e) => e.status === c.key).length}</p>
            <div className="space-y-2">
              {items.filter((e) => e.status === c.key).sort((a, b) => rice(b) - rice(a)).map((e) => (
                <div key={e.id} className="rounded-md border border-border bg-background p-2">
                  <p className="text-sm">{e.title}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{[e.segment, e.channel].filter(Boolean).join(" · ")}</p>
                  <p className="tabular mt-1 text-[11px]">RICE <span className="font-semibold text-primary">{Math.round(rice(e))}</span></p>
                  {e.result ? <p className="mt-1 text-[11px] text-muted-foreground">{e.result}</p> : null}
                  <select aria-label={`Move ${e.title}`} className="mt-2 w-full rounded border border-border bg-surface-2 px-1 py-0.5 text-[11px]" value={e.status} onChange={(ev) => move(e.id, ev.target.value as ExpStatus)}>
                    {COLS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
