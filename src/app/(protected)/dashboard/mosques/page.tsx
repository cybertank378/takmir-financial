import { Suspense } from "react";
import { isPlatformAdminRole } from "@/libs/enums";
import { MosqueDirectorySection } from "@/sections/mosques/pages/MosqueDirectorySection";
import { MosqueProfileSection } from "@/sections/mosques/pages/MosqueProfileSection";
import { getAuthContext } from "@/security/AuthContext";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardMosquesContent() {
  const session = await getAuthContext();

  if (isPlatformAdminRole(session?.role)) {
    return <MosqueDirectorySection />;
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
