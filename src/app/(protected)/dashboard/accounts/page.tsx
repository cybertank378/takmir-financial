import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountsSection } from "@/sections/accounts/pages/AccountsSection";
import { getAuthContext } from "@/security/AuthContext";
import { isPlatformRole } from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardAccountsContent() {
  const session = await getAuthContext();
  const role = session?.role?.toUpperCase() ?? "";
  if (isPlatformRole(role)) {
    redirect(ROUTES.DASHBOARD);
  }
  const canCreate = role === "OWNER" || role === "TREASURER";
  const canDeactivate = role === "OWNER";
  return (
    <AccountsSection canCreate={canCreate} canDeactivate={canDeactivate} />
  );
}

export default function DashboardAccountsPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardAccountsContent />
    </Suspense>
  );
}
