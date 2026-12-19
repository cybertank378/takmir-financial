import { Suspense } from "react";
import { MosqueTvSection } from "@/sections/public-portal/pages/MosqueTvSection";

async function PublicMosqueTvContent({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;
  return <MosqueTvSection slug={slug} />;
}

export default function PublicMosqueTvPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#080E1A] text-emerald-100">
          Memuat layar transparansi masjid...
        </div>
      }
    >
      <PublicMosqueTvContent params={params} />
    </Suspense>
  );
}
