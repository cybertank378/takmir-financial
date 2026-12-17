import { redirect } from "next/navigation";
import { UserRole } from "@/libs/enums";
import { getAuthContext } from "@/security/AuthContext";
import { ROUTES } from "@/shared/constants/routes";
import { BendaharaDashboard } from "./components/BendaharaDashboard";
import { KetuaDkmDashboard } from "./components/KetuaDkmDashboard";
import { PengawasDashboard } from "./components/PengawasDashboard";
import { SuperAdminDashboard } from "./components/SuperAdminDashboard";

export default async function DashboardPage() {
  const session = await getAuthContext();

  if (!session) {
    redirect(ROUTES.LOGIN);
  }

  switch (session.role) {
    case "SUPER_ADMIN":
    case UserRole.SUPER_ADMIN:
      return <SuperAdminDashboard />;

    case "OWNER":
    case UserRole.KETUA_DKM:
      return <KetuaDkmDashboard />;

    case "AUDITOR":
    case UserRole.PENGAWAS:
      return <PengawasDashboard />;

    default:
      return <BendaharaDashboard />;
  }
}
