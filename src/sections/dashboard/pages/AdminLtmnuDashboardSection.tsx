"use client";

import {
  AdminLtmnuDashboardView,
  type AdminLtmnuDashboardViewProps,
} from "@/sections/dashboard/organisms/AdminLtmnuDashboardView";

export type AdminLtmnuDashboardProps = AdminLtmnuDashboardViewProps;

export function AdminLtmnuDashboardSection(props: AdminLtmnuDashboardProps) {
  return <AdminLtmnuDashboardView {...props} />;
}

export { AdminLtmnuDashboardSection as AdminLtmnuDashboard };
