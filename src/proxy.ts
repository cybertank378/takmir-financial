import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/core/env";
import {
  REQUEST_ID_HEADER,
  TENANT_DOMAIN_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { RESERVED_SLUGS } from "@/modules/mosques/domain/value-objects/MosqueSlug";
import {
  PROTECTED_ROUTES,
  PUBLIC_API_PREFIXES,
  PUBLIC_PAGE_PATHS,
  PUBLIC_ROUTES,
} from "@/shared/constants/routes";

function extractHostname(hostHeader: string | null): string {
  if (!hostHeader) {
    return "";
  }
  return hostHeader.split(":")[0]?.trim().toLowerCase() ?? "";
}

export function resolveTenantDomainFromHost(
  hostHeader: string | null,
): string | undefined {
  const hostname = extractHostname(hostHeader);
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost")
  ) {
    return undefined;
  }

  const baseDomain = env.NEXT_PUBLIC_BASE_DOMAIN.toLowerCase();
  if (hostname === baseDomain || hostname.endsWith(`.${baseDomain}`)) {
    return undefined;
  }

  return hostname;
}

export function resolveTenantSlugFromHost(
  hostHeader: string | null,
): string | undefined {
  if (!hostHeader) {
    return env.NEXT_PUBLIC_DEV_TENANT_SLUG;
  }

  const hostname = extractHostname(hostHeader);
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1") {
    return env.NEXT_PUBLIC_DEV_TENANT_SLUG;
  }

  const baseDomain = env.NEXT_PUBLIC_BASE_DOMAIN.toLowerCase();
  if (hostname === baseDomain) {
    return undefined;
  }

  if (hostname.endsWith(`.${baseDomain}`)) {
    const candidate = hostname.slice(0, -(baseDomain.length + 1));
    if (
      candidate &&
      !RESERVED_SLUGS.has(candidate) &&
      !candidate.includes(".")
    ) {
      return candidate;
    }
    return undefined;
  }

  // Fallback for local subdomain testing like <slug>.localhost
  if (hostname.endsWith(".localhost")) {
    const candidate = hostname.slice(0, -".localhost".length);
    if (candidate && !RESERVED_SLUGS.has(candidate)) {
      return candidate;
    }
    return undefined;
  }

  // Custom domain host — resolved via x-tenant-domain instead of x-tenant-slug
  return undefined;
}

export function isPublicPath(pathname: string): boolean {
  if (
    PUBLIC_PAGE_PATHS.includes(pathname as (typeof PUBLIC_PAGE_PATHS)[number])
  ) {
    return true;
  }

  if (
    pathname === PUBLIC_ROUTES.PUBLIC_PREFIX ||
    pathname.startsWith(`${PUBLIC_ROUTES.PUBLIC_PREFIX}/`) ||
    pathname === "/tv" ||
    /^\/[^/]+\/tv$/.test(pathname)
  ) {
    return true;
  }

  return PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);

  const requestId =
    requestHeaders.get(REQUEST_ID_HEADER)?.trim() ||
    `req_${crypto.randomUUID()}`;
  requestHeaders.set(REQUEST_ID_HEADER, requestId);

  const hostHeader =
    requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    requestHeaders.get("host");
  const tenantSlug = resolveTenantSlugFromHost(hostHeader);
  const tenantDomain = resolveTenantDomainFromHost(hostHeader);

  if (tenantSlug) {
    requestHeaders.set(TENANT_SLUG_HEADER, tenantSlug);
  } else if (tenantDomain) {
    requestHeaders.set(TENANT_DOMAIN_HEADER, tenantDomain);
  }

  const isPrivateFileApi =
    pathname === "/api/files" || pathname.startsWith("/api/files/");

  if (isPrivateFileApi) {
    const sessionCookie = request.cookies.get(env.TAKMIR_SESSION_COOKIE_NAME);
    if (!sessionCookie?.value) {
      const unauthorizedResponse = NextResponse.json(
        {
          success: false,
          message:
            "Sesi autentikasi diperlukan untuk mengakses dokumen privat.",
          error: {
            code: "ERR_UNAUTHORIZED",
          },
          meta: {
            requestId,
          },
        },
        { status: 401 },
      );
      unauthorizedResponse.headers.set(REQUEST_ID_HEADER, requestId);
      unauthorizedResponse.headers.set("Cache-Control", "private, no-store");
      return unauthorizedResponse;
    }
  }

  const isProtectedDashboard =
    pathname === PROTECTED_ROUTES.DASHBOARD ||
    pathname.startsWith(`${PROTECTED_ROUTES.DASHBOARD}/`);

  if (isProtectedDashboard && !isPublicPath(pathname)) {
    const sessionCookie = request.cookies.get(env.TAKMIR_SESSION_COOKIE_NAME);
    if (!sessionCookie?.value) {
      const loginUrl = new URL(PUBLIC_ROUTES.LOGIN, request.url);
      loginUrl.searchParams.set("redirect", pathname);
      const redirectResponse = NextResponse.redirect(loginUrl);
      redirectResponse.headers.set(REQUEST_ID_HEADER, requestId);
      return redirectResponse;
    }
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set(REQUEST_ID_HEADER, requestId);
  if (isPrivateFileApi) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

export const config = {
  matcher: [
    "/api/files/:path*",
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
