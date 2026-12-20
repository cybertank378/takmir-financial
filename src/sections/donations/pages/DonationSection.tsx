"use client";

import { DonationDashboardView } from "@/sections/donations/organisms/DonationDashboardView";
import type { RbacRole } from "@/security/rbacConfig";

export interface DonationSectionProps {
  readonly role?: RbacRole;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
}

export function DonationSection({
  role,
  planCode,
  subscriptionStatus,
}: DonationSectionProps) {
  return (
    <div className="w-full space-y-6">
      <DonationDashboardView
        role={role}
        planCode={planCode}
        subscriptionStatus={subscriptionStatus}
      />
    </div>
  );
}
