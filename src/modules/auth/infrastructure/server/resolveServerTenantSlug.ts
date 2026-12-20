import { headers } from "next/headers";
import { env } from "@/core/env";
import { TENANT_DOMAIN_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { AuthRepository } from "@/modules/auth/infrastructure/repo/AuthRepository";

export async function resolveServerTenantSlug(): Promise<string | undefined> {
  try {
    const reqHeaders = await headers();
    const headerSlug = reqHeaders.get(TENANT_SLUG_HEADER)?.trim();
    if (headerSlug) {
      return headerSlug.toLowerCase();
    }

    const tenantDomain = reqHeaders.get(TENANT_DOMAIN_HEADER)?.trim();
    if (tenantDomain) {
      const authRepo = new AuthRepository();
      const identityResult = await authRepo.getPublicTenantIdentity({
        domain: tenantDomain,
      });
      if (identityResult.isSuccess) {
        const identity = identityResult.getValue();
        if (identity?.slug) {
          return identity.slug;
        }
      }
    }
  } catch {
    // Outside Next.js request lifecycle (e.g., static prerender or unit tests)
  }

  return env.NEXT_PUBLIC_DEV_TENANT_SLUG?.trim() || undefined;
}
