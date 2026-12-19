"use client";

import { Shield } from "lucide-react";
import { useEffect, useState } from "react";
import type { PublicTenantIdentityDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import Badge from "@/shared-ui/components/Badge";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import Skeleton from "@/shared-ui/components/Skeleton";

export interface TenantContextBadgeProps {
  readonly slug?: string;
  readonly initialIdentity?: PublicTenantIdentityDTO | null;
}

export function TenantContextBadge({
  slug,
  initialIdentity,
}: TenantContextBadgeProps) {
  const { getTenantContext } = useAuthApi();
  const [identity, setIdentity] = useState<PublicTenantIdentityDTO | null>(
    initialIdentity ?? null,
  );
  const [isChecking, setIsChecking] = useState(initialIdentity === undefined);

  useEffect(() => {
    if (initialIdentity !== undefined) {
      setIdentity(initialIdentity);
      setIsChecking(false);
      return;
    }

    let cancelled = false;
    getTenantContext(slug)
      .then((data) => {
        if (!cancelled) {
          setIdentity(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIdentity(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsChecking(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getTenantContext, initialIdentity, slug]);

  if (isChecking) {
    return <Skeleton height={32} className="w-64 rounded-full" />;
  }

  if (identity) {
    return (
      <div className="flex flex-col items-start gap-1">
        <Badge color="success" variant="soft" className="gap-1.5 px-3 py-1">
          <MasjidIcon className="h-3.5 w-3.5 shrink-0" />
          <span>Workspace Masjid/Musholla: {identity.mosqueName}</span>
        </Badge>
        {identity.region ? (
          <p className="text-xs text-[var(--color-text-muted)]">
            Wilayah: {identity.region}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <Badge color="secondary" variant="soft" className="gap-1.5 px-3 py-1">
      <Shield className="h-3.5 w-3.5 shrink-0" />
      <span>Portal Masuk Terpadu — Pengurus DKM &amp; Admin Platform</span>
    </Badge>
  );
}
