import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useCompany } from "@/lib/company";
import { getCompanyKit } from "@/lib/company-kits.functions";
import type { KitKind, KitMap } from "@/lib/company-kits";
import { Button } from "@/components/ui/button";

export function useKit<K extends KitKind>(kind: K) {
  const { current } = useCompany();
  const companyId = current?.id ?? "";
  const fetchKit = useServerFn(getCompanyKit);
  const q = useQuery({
    queryKey: ["kit", kind, companyId],
    queryFn: async () => JSON.parse(await fetchKit({ data: { companyId, kind } })) as KitMap[K],
    enabled: !!companyId,
    staleTime: Infinity,
    retry: false,
  });
  return { ...q, companyId, company: current };
}

/** Loading, error and "regenerate" chrome shared by every tool. */
export function KitGate<K extends KitKind>({ kind, label, children }: { kind: K; label: string; children: (kit: KitMap[K]) => ReactNode }) {
  const q = useKit(kind);
  const fetchKit = useServerFn(getCompanyKit);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (q.isLoading || (!q.data && !q.error)) {
    return <p className="panel flex items-center gap-2 p-5 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Building {q.company?.name}&rsquo;s {label} from its dashboard. This takes about a minute the first time…</p>;
  }
  if (q.error || !q.data) {
    return <div className="panel p-5 text-sm" role="alert"><p className="text-destructive">{(q.error as Error)?.message ?? "Could not load."}</p><Button className="mt-3" size="sm" onClick={() => void q.refetch()}>Try again</Button></div>;
  }
  const regen = async () => {
    setBusy(true); setErr(null);
    try { const fresh = JSON.parse(await fetchKit({ data: { companyId: q.companyId, kind, fresh: true } })) as KitMap[K]; qc.setQueryData(["kit", kind, q.companyId], fresh); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not regenerate."); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-6">
      {children(q.data)}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {err ? <p role="alert" className="text-xs text-destructive">{err}</p> : null}
        <Button variant="outline" size="sm" disabled={busy} onClick={() => void regen()}>{busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}Regenerate from latest dashboard</Button>
      </div>
    </div>
  );
}

export const Score = ({ value, max = 5 }: { value: number; max?: number }) => (
  <div className="flex items-center gap-2">
    <div className="h-1.5 w-20 overflow-hidden rounded bg-surface-2"><div className="h-full rounded bg-primary" style={{ width: `${(value / max) * 100}%` }} /></div>
    <span className="tabular text-xs text-muted-foreground">{value}</span>
  </div>
);

export function Chips<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={`rounded-full border px-3 py-1 text-xs ${o === value ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}>{o}</button>
      ))}
    </div>
  );
}

export const TONE: Record<string, string> = {
  high: "border-destructive/40 bg-destructive/10 text-destructive",
  medium: "border-modeled/40 bg-modeled/10 text-modeled",
  low: "border-border bg-surface-2 text-muted-foreground",
};
