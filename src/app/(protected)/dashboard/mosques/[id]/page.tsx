import { Suspense } from "react";
import { MosqueDetailSection } from "@/sections/mosques/pages/MosqueDetailSection";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardMosqueDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MosqueDetailSection mosqueId={id} />;
}

export default function DashboardMosqueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardMosqueDetailContent params={params} />
    </Suspense>
  );
}
