"use client";

import { AccountsView } from "@/sections/accounts/organisms/AccountsView";

export interface AccountsSectionProps {
  readonly canManage?: boolean;
  readonly canCreate?: boolean;
  readonly canDeactivate?: boolean;
}

export function AccountsSection({
  canManage,
  canCreate,
  canDeactivate,
}: AccountsSectionProps) {
  return (
    <AccountsView
      canCreate={canCreate ?? canManage ?? false}
      canDeactivate={canDeactivate ?? canManage ?? false}
    />
  );
}
