import { Suspense } from "react";
import { MosqueRepository } from "@/modules/mosques/infrastructure/repo/MosqueRepository";
import { ReconciliationSection } from "@/sections/reconciliation/pages/ReconciliationSection";
import { getAuthContext } from "@/security/AuthContext";
import Skeleton from "@/shared-ui/components/Skeleton";

async function ReconciliationPageContent() {
  const session = await getAuthContext();
  let planCode: string | null = null;
  let subscriptionStatus: string | null = session?.subscriptionStatus ?? null;

  try {
    const profileRes = await new MosqueRepository().getMyMosqueProfile();
    if (profileRes.isSuccess) {
      const entity = profileRes.getValue();
      planCode = entity.planCode;
      subscriptionStatus = entity.subscriptionStatus;
    }
  } catch {
    // Fallback aman jika takmir-fund sementara tidak dapat dijangkau
  }

  return (
    <ReconciliationSection
      planCode={planCode}
      subscriptionStatus={subscriptionStatus}
    />
  );
}

export default function ReconciliationPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <ReconciliationPageContent />
    </Suspense>
  );
}
