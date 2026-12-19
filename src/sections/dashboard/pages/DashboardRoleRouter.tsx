import { redirect } from "next/navigation";
import { UserRole } from "@/libs/enums";
import { AdminLtmnuDashboard } from "@/sections/dashboard/pages/AdminLtmnuDashboardSection";
import { BendaharaDashboard } from "@/sections/dashboard/pages/BendaharaDashboardSection";
import { KetuaDkmDashboard } from "@/sections/dashboard/pages/KetuaDkmDashboardSection";
import { PengawasDashboard } from "@/sections/dashboard/pages/PengawasDashboardSection";
import { StaffDashboard } from "@/sections/dashboard/pages/StaffDashboardSection";
import { SuperAdminDashboard } from "@/sections/dashboard/pages/SuperAdminDashboardSection";
import { getAuthContext } from "@/security/AuthContext";
import { ROUTES } from "@/shared/constants/routes";

export async function DashboardRoleRouter() {
  const session = await getAuthContext();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  switch (session.role.toUpperCase()) {
    case "SUPER_ADMIN":
    case UserRole.SUPER_ADMIN:
      return <SuperAdminDashboard />;

    case "ADMIN_LTMNU":
    case "LTMNU_ADMIN":
    case UserRole.ADMIN_LTMNU:
      return <AdminLtmnuDashboard />;

    case "OWNER":
    case UserRole.KETUA_DKM:
      return <KetuaDkmDashboard />;

    case "TREASURER":
    case UserRole.BENDAHARA:
      return <BendaharaDashboard />;

    case "AUDITOR":
    case UserRole.PENGAWAS:
      return <PengawasDashboard />;

    default:
      return <StaffDashboard tenantSlug={session.tenantSlug ?? null} />;
  }
}
