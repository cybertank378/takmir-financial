import { Suspense } from "react";
import { resolveServerTenantSlug } from "@/modules/auth/infrastructure/server/resolveServerTenantSlug";
import { PublicPortalSection } from "@/sections/public-portal/pages/PublicPortalSection";

async function PortalContent() {
  const initialSlug = await resolveServerTenantSlug();
  return <PublicPortalSection initialSlug={initialSlug} />;
}

export default function PortalPage() {
  return (
    <Suspense fallback={<PublicPortalSection />}>
      <PortalContent />
    </Suspense>
  );
}
