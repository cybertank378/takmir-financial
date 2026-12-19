"use client";

import { MosqueDetailView } from "@/sections/mosques/organisms/MosqueDetailView";

export interface MosqueDetailSectionProps {
  readonly mosqueId: string;
}

export function MosqueDetailSection({ mosqueId }: MosqueDetailSectionProps) {
  return (
    <div className="w-full space-y-6">
      <MosqueDetailView mosqueId={mosqueId} />
    </div>
  );
}
