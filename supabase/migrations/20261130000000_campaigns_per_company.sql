ALTER TABLE public.generated_campaigns ADD COLUMN IF NOT EXISTS company_id uuid;
CREATE INDEX IF NOT EXISTS generated_campaigns_company_id_idx ON public.generated_campaigns (company_id);