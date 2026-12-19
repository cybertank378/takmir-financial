import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdoptionStatsSection } from "@/sections/platform/pages/AdoptionStatsSection";
import { getAuthContext } from "@/security/AuthContext";
import { isPlatformRole } from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function AdoptionPageContent() {
  const session = await getAuthContext();
  if (!session) {
    redirect(ROUTES.LOGIN);
  }
  if (!isPlatformRole(session.role)) {
    redirect(ROUTES.DASHBOARD);
  }
  return <AdoptionStatsSection />;
}

export default function DashboardAdoptionPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <AdoptionPageContent />
    </Suspense>
  );
}
