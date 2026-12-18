import type { ReactNode } from "react";
import { TenantAutonomousPageGuard } from "@/security/guards/TenantAutonomousPageGuard";

export default function UsersGuardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <TenantAutonomousPageGuard>{children}</TenantAutonomousPageGuard>;
}
