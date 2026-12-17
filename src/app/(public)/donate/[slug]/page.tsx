import { PublicDonationSection } from "@/sections/donations/pages/PublicDonationSection";

export default async function PublicDonateCampaignPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;
  return <PublicDonationSection slug={slug} />;
}
