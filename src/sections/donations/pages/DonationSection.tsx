"use client";

import { DonationDashboardView } from "@/sections/donations/organisms/DonationDashboardView";
import type { RbacRole } from "@/security/rbacConfig";

export interface DonationSectionProps {
  readonly role?: RbacRole;
}

export function DonationSection({ role }: DonationSectionProps) {
  return (
    <div className="w-full space-y-6">
      <DonationDashboardView role={role} />
    </div>
  );
}
