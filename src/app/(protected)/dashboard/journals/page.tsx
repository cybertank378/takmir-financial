import { Suspense } from "react";
import { JournalSection } from "@/sections/journals/pages/JournalSection";
import { getAuthContext } from "@/security/AuthContext";
import type { RbacRole } from "@/security/rbacConfig";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardJournalsContent() {
  const session = await getAuthContext();
  return <JournalSection role={session?.role as RbacRole | undefined} />;
}

export default function DashboardJournalsPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardJournalsContent />
    </Suspense>
  );
}
