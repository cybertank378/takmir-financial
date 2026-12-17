import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import { getAuthContext } from "@/security/AuthContext";
import { ROUTES } from "@/shared/constants/routes";
import AppLayout from "@/shared-ui/layout/AppLayout";

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAuthContext();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  const role = session.role as DomainUserRole;

  return (
    <AppLayout
      role={role}
      hasMosque={Boolean(session.tenantId || session.tenantSlug)}
      user={{
        id: session.userId,
        name: session.name ?? session.email ?? "Pengurus DKM",
        email: session.email ?? null,
        role,
      }}
    >
      {children}
    </AppLayout>
  );
}
