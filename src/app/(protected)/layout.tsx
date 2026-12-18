import { redirect } from "next/navigation";
import { connection } from "next/server";
import { type ReactNode, Suspense } from "react";
import { MosqueRepository } from "@/modules/mosques/infrastructure/repo/MosqueRepository";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import { getAuthContext } from "@/security/AuthContext";
import { isPlatformRole, isTenantRole } from "@/security/rbacConfig";
import { canAccessFinanceFlow } from "@/security/scopeGuard";
import { ROUTES } from "@/shared/constants/routes";
import AppLayout from "@/shared-ui/layout/AppLayout";

async function ProtectedLayoutContent({ children }: { children: ReactNode }) {
  await connection();
  const session = await getAuthContext();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  const role = session.role as DomainUserRole;
  let canUseFinance = !isPlatformRole(role);

  if (isTenantRole(role) && session.tenantId) {
    let tenantStatus = session.tenantStatus;
    let subscriptionStatus = session.subscriptionStatus;

    if (!tenantStatus || !subscriptionStatus) {
      try {
        const profileRes = await new MosqueRepository().getMyMosqueProfile();
        if (profileRes.isSuccess) {
          const entity = profileRes.getValue();
          tenantStatus = entity.status;
          subscriptionStatus = entity.subscriptionStatus;
        }
      } catch {
        // Fallback aman jika takmir-fund sementara tidak dapat dijangkau
      }
    }

    if (tenantStatus || subscriptionStatus) {
      canUseFinance = canAccessFinanceFlow(tenantStatus, subscriptionStatus);
    }
  }

  return (
    <AppLayout
      role={role}
      hasMosque={Boolean(session.tenantId || session.tenantSlug)}
      canUseFinance={canUseFinance}
      tenantSlug={session.tenantSlug ?? null}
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

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#f4f7f5] text-sm text-slate-500">
          Memuat ruang kerja MasjidFin...
        </div>
      }
    >
      <ProtectedLayoutContent>{children}</ProtectedLayoutContent>
    </Suspense>
  );
}
