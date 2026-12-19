import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuditLogsSection } from "@/sections/platform/pages/AuditLogsSection";
import { getAuthContext } from "@/security/AuthContext";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardAuditLogsContent() {
  const session = await getAuthContext();
  if (session?.role?.toUpperCase() !== "SUPER_ADMIN") {
    redirect(ROUTES.DASHBOARD);
  }
  return <AuditLogsSection />;
}

export default function DashboardAuditLogsPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardAuditLogsContent />
    </Suspense>
  );
}
