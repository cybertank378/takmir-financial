"use client";

import { UserView } from "@/sections/users/organisms/UserView";

export interface UserSectionProps {
  readonly canManage?: boolean;
}

export function UserSection({ canManage = false }: UserSectionProps) {
  return (
    <div className="w-full space-y-6">
      <UserView canManage={canManage} />
    </div>
  );
}
