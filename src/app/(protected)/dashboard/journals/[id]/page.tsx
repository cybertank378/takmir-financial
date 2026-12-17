import { JournalDetailSection } from "@/sections/journals/pages/JournalDetailSection";
import { getAuthContext } from "@/security/AuthContext";
import type { RbacRole } from "@/security/rbacConfig";

export default async function DashboardJournalDetailPage({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getAuthContext()]);
  return (
    <JournalDetailSection
      id={id}
      role={session?.role as RbacRole | undefined}
    />
  );
}
