"use client";

import { MosqueTvDisplayView } from "@/sections/public-portal/organisms/MosqueTvDisplayView";

export interface MosqueTvSectionProps {
  readonly slug: string;
}

export function MosqueTvSection({ slug }: MosqueTvSectionProps) {
  return <MosqueTvDisplayView slug={slug} />;
}
