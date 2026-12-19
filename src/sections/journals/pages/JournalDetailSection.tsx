"use client";

import { JournalDetailView } from "@/sections/journals/organisms/JournalDetailView";
import type { RbacRole } from "@/security/rbacConfig";

export interface JournalDetailSectionProps {
  readonly id: string;
  readonly role?: RbacRole;
}

export function JournalDetailSection({ id, role }: JournalDetailSectionProps) {
  return (
    <div className="w-full space-y-6">
      <JournalDetailView id={id} role={role} />
    </div>
  );
}
