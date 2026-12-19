import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { ReconciliationAuthorizationPolicy } from "@/modules/reconciliation/domain/policies/ReconciliationAuthorizationPolicy";
import { getAuthContext } from "@/security/AuthContext";
import { TenantAutonomousPageGuard } from "@/security/guards/TenantAutonomousPageGuard";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function ReconciliationRoleGuard({ children }: { children: ReactNode }) {
  const session = await getAuthContext();
  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  const allowed = ReconciliationAuthorizationPolicy.canList(session);
  if (
    allowed.isFailure &&
    allowed.getError().code === "ERR_FORBIDDEN_RECONCILIATION"
  ) {
    redirect(ROUTES.DASHBOARD);
  }

  return <>{children}</>;
}

export default function ReconciliationLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <TenantAutonomousPageGuard>
      <Suspense fallback={<Skeleton height={320} />}>
        <ReconciliationRoleGuard>{children}</ReconciliationRoleGuard>
      </Suspense>
    </TenantAutonomousPageGuard>
  );
}
