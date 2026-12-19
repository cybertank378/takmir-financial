"use client";

import {
  StaffDashboardView,
  type StaffDashboardViewProps,
} from "@/sections/dashboard/organisms/StaffDashboardView";

export function StaffDashboardSection(props: StaffDashboardViewProps) {
  return <StaffDashboardView {...props} />;
}

export { StaffDashboardSection as StaffDashboard };
