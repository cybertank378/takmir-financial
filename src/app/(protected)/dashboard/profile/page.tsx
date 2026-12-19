import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isPlatformAdminRole, UserRole } from "@/libs/enums";
import { MosqueProfileSection } from "@/sections/mosques/pages/MosqueProfileSection";
import { getAuthContext } from "@/security/AuthContext";
import { ROUTES } from "@/shared/constants/routes";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardProfileContent() {
  const session = await getAuthContext();
  const role = session?.role?.trim().toUpperCase() ?? "";

  if (
    isPlatformAdminRole(role) ||
    (role !== "OWNER" && role !== UserRole.KETUA_DKM)
  ) {
    redirect(ROUTES.DASHBOARD);
  }

  return <MosqueProfileSection />;
}

export default function DashboardProfilePage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardProfileContent />
    </Suspense>
  );
}
