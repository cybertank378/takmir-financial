import type { ReactNode } from "react";
import { PlatformRolePageGuard } from "@/security/guards/PlatformRolePageGuard";

export default function VerificationsGuardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <PlatformRolePageGuard allowedRoles={["SUPER_ADMIN", "ADMIN_LTMNU"]}>
      {children}
    </PlatformRolePageGuard>
  );
}
