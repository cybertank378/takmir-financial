import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { getAuthContext } from "@/security/AuthContext";
import type { PlatformRole } from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

interface PlatformRoleGuardProps {
  readonly allowedRoles: readonly PlatformRole[];
  readonly children: ReactNode;
}

async function PlatformRoleGuardContent({
  allowedRoles,
  children,
}: PlatformRoleGuardProps) {
  const session = await getAuthContext();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  const normalizedRole = session.role.trim().toUpperCase();
  const isAllowed = allowedRoles.some((r) => r === normalizedRole);

  if (!isAllowed) {
    redirect(ROUTES.DASHBOARD);
  }

  return <>{children}</>;
}

export function PlatformRolePageGuard({
  allowedRoles,
  children,
}: PlatformRoleGuardProps) {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <PlatformRoleGuardContent allowedRoles={allowedRoles}>
        {children}
      </PlatformRoleGuardContent>
    </Suspense>
  );
}
