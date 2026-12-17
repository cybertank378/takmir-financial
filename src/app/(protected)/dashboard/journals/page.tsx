import { JournalSection } from "@/sections/journals/pages/JournalSection";
import { getAuthContext } from "@/security/AuthContext";
import type { RbacRole } from "@/security/rbacConfig";

export default async function DashboardJournalsPage() {
  const session = await getAuthContext();
  return <JournalSection role={session?.role as RbacRole | undefined} />;
}
