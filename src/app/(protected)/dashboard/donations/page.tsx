import { DonationSection } from "@/sections/donations/pages/DonationSection";
import { getAuthContext } from "@/security/AuthContext";
import type { RbacRole } from "@/security/rbacConfig";

export default async function DashboardDonationsPage() {
  const session = await getAuthContext();
  return <DonationSection role={session?.role as RbacRole | undefined} />;
}
