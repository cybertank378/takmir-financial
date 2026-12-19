import { Suspense } from "react";
import { DashboardRoleRouter } from "@/sections/dashboard/pages/DashboardRoleRouter";
import Skeleton from "@/shared-ui/components/Skeleton";

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardRoleRouter />
    </Suspense>
  );
}
