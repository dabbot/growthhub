import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Building2, ArrowRight } from "lucide-react";
import { pageHead } from "@/components/dashboard/Meta";
import { useCompany } from "@/lib/company";
import { addCompany } from "@/lib/onboarding.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/start")({
  head: () =>
    pageHead(
      "Add your company",
      "Share your website and app store links and get a full growth dashboard built for your business.",
    ),
  component: StartPage,
});

export function StartPage() {
  const { current, selectCompany, requireApproval } = useCompany();
  const submit = useServerFn(addCompany);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  useEffect(() => {
    // Query invalidation can finish before CompanyProvider commits its new list.
    // Wait for that render before leaving onboarding, or AppShell sends us back.
    if (savedId && current?.id === savedId) void navigate({ to: "/", replace: true });
  }, [savedId, current?.id, navigate]);
  const [f, setF] = useState({ name: "", website: "", play: "", appstore: "", country: "India", competitors: "", description: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const input = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

  return (
    <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_minmax(0,28rem)]">
      <div>
        <Building2 className="size-8 text-primary" />
        <h1 className="mt-4 font-display text-3xl font-semibold">Add your company</h1>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">Your business, your industry, your growth plan.</p>
        {current ? <Button variant="outline" className="mt-5" asChild><Link to="/">Open {current.name} dashboard<ArrowRight className="size-4" /></Link></Button> : null}
      </div>

      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setBusy(true);
          try {
            const r = await submit({ data: f });
            await qc.invalidateQueries({ queryKey: ["access"] });
            selectCompany(r.id);
            setSavedId(r.id);
          } catch (err) {
            setError(err instanceof Error ? err.message.replace(/^\[.*?\]\s*/, "") : "Something went wrong.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <p className="font-display text-sm font-semibold">Your company</p>
        <input required className={input} aria-label="Company name" placeholder="Company name" value={f.name} onChange={set("name")} />
        <input required type="url" className={input} aria-label="Company website" placeholder="Website, e.g. https://yourcompany.com" value={f.website} onChange={set("website")} />
        <input type="url" className={input} aria-label="Google Play link" placeholder="Google Play link (optional)" value={f.play} onChange={set("play")} />
        <input type="url" className={input} aria-label="App Store link" placeholder="App Store link (optional)" value={f.appstore} onChange={set("appstore")} />
        <div className="grid grid-cols-2 gap-3">
          <input className={input} aria-label="Main country" placeholder="Main country" value={f.country} onChange={set("country")} />
          <input className={input} aria-label="Top competitors" placeholder="Top competitors (optional)" value={f.competitors} onChange={set("competitors")} />
        </div>
        <textarea
          rows={3}
          className={input}
          placeholder="In a line or two, what do you do? (helps if your site is hard to read)"
          value={f.description}
          onChange={set("description")}
        />
        <Button
          type="submit"
          disabled={busy || savedId !== null}
          className="w-full"
        >
          {busy || savedId ? <Loader2 className="size-4 animate-spin" /> : null}
          {requireApproval ? "Request my dashboard" : "Build my dashboard"}
        </Button>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </form>
    </div>
  );
}
