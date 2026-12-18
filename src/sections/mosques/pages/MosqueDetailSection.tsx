"use client";

import { MosqueDetailView } from "@/sections/mosques/organisms/MosqueDetailView";

export interface MosqueDetailSectionProps {
  readonly mosqueId: string;
}

export function MosqueDetailSection({ mosqueId }: MosqueDetailSectionProps) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <MosqueDetailView mosqueId={mosqueId} />
    </div>
  );
}
