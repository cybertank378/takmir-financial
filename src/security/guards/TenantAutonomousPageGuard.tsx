import { Lock, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { MosqueRepository } from "@/modules/mosques/infrastructure/repo/MosqueRepository";
import { getAuthContext } from "@/security/AuthContext";
import { isPlatformRole } from "@/security/rbacConfig";
import { canAccessFinanceFlow } from "@/security/scopeGuard";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";

interface TenantAutonomousPageGuardProps {
  readonly children: ReactNode;
  readonly requireFinanceSubscription?: boolean;
}

async function TenantAutonomousGuardContent({
  children,
  requireFinanceSubscription = true,
}: TenantAutonomousPageGuardProps) {
  const session = await getAuthContext();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  // SUPER_ADMIN dan ADMIN_LTMNU dilarang keras mengakses halaman finansial/otonom masjid
  if (isPlatformRole(session.role)) {
    redirect(ROUTES.DASHBOARD);
  }

  if (!session.tenantId) {
    redirect(ROUTES.DASHBOARD);
  }

  if (requireFinanceSubscription) {
    let tenantStatus = session.tenantStatus;
    let subscriptionStatus = session.subscriptionStatus;

    // Jika klaim status belum ada di token sesi, verifikasi langsung ke takmir-fund
    if (!tenantStatus || !subscriptionStatus) {
      const repo = new MosqueRepository();
      const profileRes = await repo.getMyMosqueProfile();
      if (profileRes.isSuccess) {
        const entity = profileRes.getValue();
        tenantStatus = entity.status;
        subscriptionStatus = entity.subscriptionStatus;
      }
    }

    if (
      (tenantStatus || subscriptionStatus) &&
      !canAccessFinanceFlow(tenantStatus, subscriptionStatus)
    ) {
      const isVerified = tenantStatus?.trim().toUpperCase() === "ACTIVE";
      const isSubscribed =
        subscriptionStatus?.trim().toUpperCase() === "ACTIVE";

      return (
        <div className="mx-auto max-w-2xl py-6">
          <Card
            title="Akses Manajemen Keuangan Belum Aktif"
            subtitle="Alur pencatatan dan pelaporan keuangan hanya dapat diakses oleh pengurus masjid yang sudah terverifikasi dan memiliki langganan aktif."
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  color={isVerified ? "success" : "warning"}
                  variant="soft"
                >
                  {isVerified
                    ? "Masjid Terverifikasi"
                    : "Menunggu Verifikasi LTMNU"}
                </Badge>
                <Badge
                  color={isSubscribed ? "success" : "error"}
                  variant="soft"
                >
                  {isSubscribed
                    ? "Langganan Keuangan Aktif"
                    : "Belum Berlangganan Fitur Keuangan"}
                </Badge>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
                {!isVerified ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                ) : (
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                )}
                <p>
                  {!isVerified
                    ? "Akun masjid/musholla Anda masih menunggu verifikasi dari Admin LTMNU. Setelah terverifikasi, aktifkan paket langganan manajemen keuangan untuk mulai mencatat transaksi ISAK 35."
                    : "Masjid/musholla Anda sudah terverifikasi, namun belum berlangganan fitur manajemen keuangan. Silakan aktifkan paket langganan terlebih dahulu."}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link href={ROUTES.DASHBOARD}>
                  <Button type="button" variant="outline" className="min-h-11">
                    Kembali ke Dashboard
                  </Button>
                </Link>
                <Link href={ROUTES.PROFILE}>
                  <Button type="button" variant="primary" className="min-h-11">
                    Lihat Profil &amp; Status Masjid
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      );
    }
  }

  return <>{children}</>;
}

export function TenantAutonomousPageGuard({
  children,
  requireFinanceSubscription = true,
}: TenantAutonomousPageGuardProps) {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <TenantAutonomousGuardContent
        requireFinanceSubscription={requireFinanceSubscription}
      >
        {children}
      </TenantAutonomousGuardContent>
    </Suspense>
  );
}
