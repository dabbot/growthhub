import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { BRAND } from "./brand";
import type { Access, AccessCompany } from "./onboarding.functions";
import { availableCompanies, selectedCompany } from "./company-selection";

/** Legacy data key retained for upstream compatibility. */
export type CompanyKey = typeof BRAND.key;
const STORAGE = "growth-dashboard-company-id";
type Ctx = {
  company: CompanyKey;
  current: AccessCompany | null;
  companies: AccessCompany[];
  isAdmin: boolean;
  requireApproval: boolean;
  selectCompany: (id: string) => void;
};
const Context = createContext<Ctx | null>(null);
export function CompanyProvider({ access, children }: { access: Access; children: ReactNode }) {
  const list = useMemo(() => availableCompanies(access.companies), [access.companies]);
  const [id, setId] = useState<string | null>(list[0]?.id ?? null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE);
      if (saved && list.some((c) => c.id === saved)) setId(saved);
    } catch { /* storage unavailable */ }
  }, [list]);
  const value = useMemo<Ctx>(() => {
    const current = selectedCompany(list, id);
    return {
      company: BRAND.key, current, companies: list,
      isAdmin: access.isAdmin, requireApproval: access.requireApproval,
      selectCompany: (next: string) => {
        setId(next);
        try { window.localStorage.setItem(STORAGE, next); } catch { /* storage unavailable */ }
      },
    };
  }, [id, list, access.isAdmin, access.requireApproval]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useCompany = () => {
  const v = useContext(Context);
  if (!v) throw new Error("useCompany used outside CompanyProvider");
  return v;
};
export const useIsDemo = () => useCompany().current?.demo ?? false;
