import type { ReactNode } from "react";
import { PlatformRolePageGuard } from "@/security/guards/PlatformRolePageGuard";

export default function MonitoringGuardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PlatformRolePageGuard allowedRoles={["SUPER_ADMIN"]}>
      {children}
    </PlatformRolePageGuard>
  );
}
