import { requireTeamUser } from "./require-user.server";
import { admin } from "./campaigns.server";

/** Signed-in team member who belongs to this onboarded (non-demo) company. */
export async function requireCompanyMember(companyId: string) {
  const user = await requireTeamUser();
  const isAdmin = (process.env["ADMIN_EMAILS"] ?? "").split(",").map((e) => e.trim().toLowerCase()).includes(user.email.toLowerCase());
  const { data: company } = await admin().from("companies").select("id, demo, status").eq("id", companyId).maybeSingle();
  if (!company || company.demo || company.status === "revoked") throw new Error("This company is not available.");
  if (!isAdmin) {
    const { data: member } = await admin().from("company_members").select("id").eq("company_id", companyId).eq("user_id", user.id).maybeSingle();
    if (!member) throw new Error("You do not have access to this company.");
  }
  return user;
}
