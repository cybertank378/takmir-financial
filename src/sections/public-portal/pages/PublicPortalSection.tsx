"use client";

import { PublicPortalView } from "@/sections/public-portal/organisms/PublicPortalView";

export interface PublicPortalSectionProps {
  readonly initialSlug?: string;
}

export function PublicPortalSection({ initialSlug }: PublicPortalSectionProps) {
  return <PublicPortalView initialSlug={initialSlug} />;
}
