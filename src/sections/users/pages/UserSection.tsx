"use client";

import { UserView } from "@/sections/users/organisms/UserView";

export interface UserSectionProps {
  readonly canManage?: boolean;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
}

export function UserSection({
  canManage = false,
  planCode,
  subscriptionStatus,
}: UserSectionProps) {
  return (
    <div className="w-full space-y-6">
      <UserView
        canManage={canManage}
        planCode={planCode}
        subscriptionStatus={subscriptionStatus}
      />
    </div>
  );
}
