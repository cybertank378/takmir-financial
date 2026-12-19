import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FundsSection } from "@/sections/funds/pages/FundsSection";
import { getAuthContext } from "@/security/AuthContext";
import { isPlatformRole } from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardFundsContent() {
  const session = await getAuthContext();
  const role = session?.role?.toUpperCase() ?? "";
  if (isPlatformRole(role)) {
    redirect(ROUTES.DASHBOARD);
  }
  const canCreate = role === "OWNER" || role === "TREASURER";
  const canUpdate = role === "OWNER";
  return <FundsSection canCreate={canCreate} canUpdate={canUpdate} />;
}

export default function DashboardFundsPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardFundsContent />
    </Suspense>
  );
}
