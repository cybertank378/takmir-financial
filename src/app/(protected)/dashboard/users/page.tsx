import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserSection } from "@/sections/users/pages/UserSection";
import { getAuthContext } from "@/security/AuthContext";
import { isPlatformRole } from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardUsersContent() {
  const session = await getAuthContext();
  const role = session?.role?.toUpperCase() ?? "";
  if (isPlatformRole(role)) {
    redirect(ROUTES.DASHBOARD);
  }
  const canManage = role === "OWNER";
  return (
    <UserSection
      canManage={canManage}
      planCode={session?.planCode}
      subscriptionStatus={session?.subscriptionStatus}
    />
  );
}

export default function DashboardUsersPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardUsersContent />
    </Suspense>
  );
}
