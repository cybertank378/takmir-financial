"use client";

import {
  SuperAdminDashboardView,
  type SuperAdminDashboardViewProps,
} from "@/sections/dashboard/organisms/SuperAdminDashboardView";

export type SuperAdminDashboardProps = SuperAdminDashboardViewProps;

export function SuperAdminDashboardSection(props: SuperAdminDashboardProps) {
  return <SuperAdminDashboardView {...props} />;
}

export { SuperAdminDashboardSection as SuperAdminDashboard };
