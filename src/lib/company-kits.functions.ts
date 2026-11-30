import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { KIT_KINDS, normaliseKit } from "./company-kits";

const Kind = z.enum(KIT_KINDS);

export const getCompanyKit = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ companyId: z.string().uuid(), kind: Kind, fresh: z.boolean().optional() }).parse(d))
  .handler(async ({ data }) => {
    const { requireCompanyMember } = await import("./company-access.server");
    await requireCompanyMember(data.companyId);
    const { getKit } = await import("./company-kits.server");
    return JSON.stringify(await getKit(data.companyId, data.kind, data.fresh ?? false));
  });

/** Only the experiment board is edited by people; other kits are regenerated. */
export const saveExperiments = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ companyId: z.string().uuid(), experiments: z.array(z.record(z.string(), z.unknown())).max(60) }).parse(d))
  .handler(async ({ data }) => {
    const { requireCompanyMember } = await import("./company-access.server");
    await requireCompanyMember(data.companyId);
    const { saveKit } = await import("./company-kits.server");
    await saveKit(data.companyId, "experiments", normaliseKit("experiments", { experiments: data.experiments }));
    return { ok: true as const };
  });
