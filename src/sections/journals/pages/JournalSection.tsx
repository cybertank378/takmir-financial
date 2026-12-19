"use client";

import { JournalView } from "@/sections/journals/organisms/JournalView";
import type { RbacRole } from "@/security/rbacConfig";

export interface JournalSectionProps {
  readonly role?: RbacRole;
}

export function JournalSection({ role }: JournalSectionProps) {
  return (
    <div className="w-full space-y-6">
      <JournalView role={role} />
    </div>
  );
}
