import { cookies } from "next/headers";
import { connection } from "next/server";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";

export interface SessionUser extends AuthorizationContext {
  tenantSlug?: string;
  email?: string;
  name?: string;
  accessToken: string;
  expiresAt?: number;
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  const padded = pad ? normalized + "=".repeat(4 - pad) : normalized;
  return Buffer.from(padded, "base64").toString("utf8");
}

function isExpired(expSecondsOrMs?: number): boolean {
  if (!expSecondsOrMs || !Number.isFinite(expSecondsOrMs)) {
    return false;
  }
  // Treat values < 1e12 as Unix seconds, otherwise milliseconds
  const expMs =
    expSecondsOrMs < 1_000_000_000_000 ? expSecondsOrMs * 1000 : expSecondsOrMs;
  return Date.now() >= expMs;
}

export function parseSessionCookie(rawValue: string): SessionUser | null {
  if (!rawValue || rawValue.trim().length === 0) {
    return null;
  }

  const trimmed = rawValue.trim();

  // Case 1: JSON-encoded session payload stored in HttpOnly cookie
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Partial<SessionUser>;
      if (!parsed.userId || !parsed.role || !parsed.accessToken) {
        return null;
      }
      if (isExpired(parsed.expiresAt)) {
        return null;
      }
      return {
        userId: parsed.userId,
        tenantId: parsed.tenantId || undefined,
        tenantSlug: parsed.tenantSlug || undefined,
        tenantStatus: parsed.tenantStatus || undefined,
        subscriptionStatus: parsed.subscriptionStatus || undefined,
        role: parsed.role.trim().toUpperCase(),
        email: parsed.email,
        name: parsed.name,
        accessToken: parsed.accessToken,
        expiresAt: parsed.expiresAt,
        permissions: parsed.permissions,
      };
    } catch {
      return null;
    }
  }

  // Case 2: Raw JWT stored directly in session cookie
  const segments = trimmed.split(".");
  if (segments.length === 3 && segments[1]) {
    try {
      const claims = JSON.parse(decodeBase64Url(segments[1])) as {
        sub?: string;
        id?: string;
        user_id?: string;
        userId?: string;
        tenant_id?: string | null;
        tenantId?: string | null;
        mosqueId?: string | null;
        mosque_id?: string | null;
        tenant_slug?: string | null;
        tenantSlug?: string | null;
        tenant_status?: string | null;
        tenantStatus?: string | null;
        subscription_status?: string | null;
        subscriptionStatus?: string | null;
        role?: string;
        email?: string;
        name?: string;
        exp?: number;
      };

      const userId = claims.sub ?? claims.user_id ?? claims.userId ?? claims.id;
      if (!userId || !claims.role || isExpired(claims.exp)) {
        return null;
      }

      return {
        userId,
        tenantId:
          claims.tenant_id ??
          claims.tenantId ??
          claims.mosqueId ??
          claims.mosque_id ??
          undefined,
        tenantSlug: claims.tenant_slug ?? claims.tenantSlug ?? undefined,
        tenantStatus: claims.tenant_status ?? claims.tenantStatus ?? undefined,
        subscriptionStatus:
          claims.subscription_status ?? claims.subscriptionStatus ?? undefined,
        role: claims.role.trim().toUpperCase(),
        email: claims.email,
        name: claims.name,
        accessToken: trimmed,
        expiresAt: claims.exp,
      };
    } catch {
      return null;
    }
  }

  return null;
}

export async function getAuthContext(): Promise<SessionUser | null> {
  try {
    try {
      await connection();
    } catch {
      // Outside Next.js request lifecycle (e.g. Vitest unit tests)
    }
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(env.TAKMIR_SESSION_COOKIE_NAME);
    if (!sessionCookie?.value) {
      return null;
    }
    return parseSessionCookie(sessionCookie.value);
  } catch {
    return null;
  }
}

export async function requireAuthContext(): Promise<
  Result<SessionUser, AppError>
> {
  const session = await getAuthContext();
  if (!session) {
    return Result.fail(
      new AppError("Sesi tidak valid atau telah berakhir", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }
  return Result.ok(session);
}
