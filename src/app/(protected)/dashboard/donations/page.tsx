import { Suspense } from "react";
import { DonationSection } from "@/sections/donations/pages/DonationSection";
import { getAuthContext } from "@/security/AuthContext";
import type { RbacRole } from "@/security/rbacConfig";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardDonationsContent() {
  const session = await getAuthContext();
  return <DonationSection role={session?.role as RbacRole | undefined} />;
}

export default function DashboardDonationsPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardDonationsContent />
    </Suspense>
  );
}
