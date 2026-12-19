import { Suspense } from "react";
import { JournalDetailSection } from "@/sections/journals/pages/JournalDetailSection";
import { getAuthContext } from "@/security/AuthContext";
import type { RbacRole } from "@/security/rbacConfig";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardJournalDetailContent({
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

export default function DashboardJournalDetailPage({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardJournalDetailContent params={params} />
    </Suspense>
  );
}
