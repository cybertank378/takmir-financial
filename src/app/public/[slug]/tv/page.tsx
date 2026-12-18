import { MosqueTvSection } from "@/sections/public-portal/pages/MosqueTvSection";

export default async function PublicMosqueTvPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}) {
  const { slug } = await params;
  return <MosqueTvSection slug={slug} />;
}
