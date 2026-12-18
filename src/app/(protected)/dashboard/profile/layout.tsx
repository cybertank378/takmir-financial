import type { ReactNode } from "react";
import { TenantAutonomousPageGuard } from "@/security/guards/TenantAutonomousPageGuard";

export default function ProfileGuardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <TenantAutonomousPageGuard requireFinanceSubscription={false}>
      {children}
    </TenantAutonomousPageGuard>
  );
}
