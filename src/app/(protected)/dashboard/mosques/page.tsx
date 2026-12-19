import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isPlatformAdminRole, UserRole } from "@/libs/enums";
import { MosqueDirectorySection } from "@/sections/mosques/pages/MosqueDirectorySection";
import { MosqueProfileSection } from "@/sections/mosques/pages/MosqueProfileSection";
import { getAuthContext } from "@/security/AuthContext";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardMosquesContent() {
  const session = await getAuthContext();
  const role = session?.role?.trim().toUpperCase() ?? "";

  if (isPlatformAdminRole(role)) {
    return <MosqueDirectorySection />;
  }

  if (role !== "OWNER" && role !== UserRole.KETUA_DKM) {
    redirect(ROUTES.DASHBOARD);
  }

  return <MosqueProfileSection />;
}

export default function DashboardMosquesPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardMosquesContent />
    </Suspense>
  );
}
