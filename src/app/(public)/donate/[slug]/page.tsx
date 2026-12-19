import { Suspense } from "react";
import { PublicDonationSection } from "@/sections/donations/pages/PublicDonationSection";
import Skeleton from "@/shared-ui/components/Skeleton";

async function PublicDonateCampaignContent({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;
  return <PublicDonationSection slug={slug} />;
}

export default function PublicDonateCampaignPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton height={360} />}>
      <PublicDonateCampaignContent params={params} />
    </Suspense>
  );
}
