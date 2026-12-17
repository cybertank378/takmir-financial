"use client";

import { PublicDonationCheckoutView } from "@/sections/donations/organisms/PublicDonationCheckoutView";

export interface PublicDonationSectionProps {
  readonly slug: string;
}

export function PublicDonationSection({ slug }: PublicDonationSectionProps) {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 py-4">
      <PublicDonationCheckoutView slug={slug} />
    </div>
  );
}
