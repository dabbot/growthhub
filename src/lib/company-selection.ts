import type { AccessCompany } from "./onboarding.functions";

/** Only real company workspaces can be selected, including after a stale saved choice. */
export function availableCompanies(companies: AccessCompany[]) {
  return companies.filter((company) => !company.demo);
}

export function selectedCompany(companies: AccessCompany[], id: string | null) {
  const available = availableCompanies(companies);
  return available.find((company) => company.id === id) ?? available[0] ?? null;
}
