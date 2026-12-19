import { Suspense } from "react";
import { CreateJournalSection } from "@/sections/journals/pages/CreateJournalSection";
import { getAuthContext } from "@/security/AuthContext";
import Skeleton from "@/shared-ui/components/Skeleton";

async function DashboardJournalsCreateContent() {
  const session = await getAuthContext();
  const role = session?.role?.toUpperCase() ?? "";
  const isDraftOnly = role === "STAFF" || role === "PENGURUS_MASJID";
  return <CreateJournalSection isDraftOnly={isDraftOnly} />;
}

export default function DashboardJournalsCreatePage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <DashboardJournalsCreateContent />
    </Suspense>
  );
}
