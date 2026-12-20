import { redirect } from "next/navigation";
import { Suspense } from "react";
import { resolveServerTenantSlug } from "@/modules/auth/infrastructure/server/resolveServerTenantSlug";
import { MosqueTvSection } from "@/sections/public-portal/pages/MosqueTvSection";
import { PUBLIC_ROUTES } from "@/shared/constants/routes";

async function CustomDomainMosqueTvContent() {
  const slug = await resolveServerTenantSlug();
  if (!slug) {
    redirect(PUBLIC_ROUTES.PORTAL_DIRECTORY);
  }
  return <MosqueTvSection slug={slug} />;
}

export default function CustomDomainMosqueTvPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#080E1A] text-emerald-100">
          Memuat layar transparansi masjid...
        </div>
      }
    >
      <CustomDomainMosqueTvContent />
    </Suspense>
  );
}
