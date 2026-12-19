import { cookies } from "next/headers";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";

export const TAKMIR_CTX_COOKIE_NAME = "takmir_ctx";

export interface SessionContextCookiePayload {
  userId?: string;
  effectiveRole?: string;
  platformRole?: string;
  isPlatformRole?: boolean;
  isDemo?: boolean;
  onboardingRequired?: boolean;
  tenantId?: string;
  tenantSlug?: string;
  mosqueName?: string;
  mosqueType?: string;
  tenantStatus?: string;
  planCode?: string;
  subscriptionStatus?: string;
  name?: string;
  email?: string;
}

export interface SessionUser extends AuthorizationContext {
  tenantSlug?: string;
  platformRole?: string;
  isPlatformRole?: boolean;
  isDemo?: boolean;
  onboardingRequired?: boolean;
  mosqueName?: string;
  mosqueType?: string;
  planCode?: string;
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

export function parseContextCookie(
  rawContextValue?: string | null,
): SessionContextCookiePayload | null {
  if (!rawContextValue || !rawContextValue.trim().startsWith("{")) {
    return null;
  }
  try {
    return JSON.parse(rawContextValue.trim()) as SessionContextCookiePayload;
  } catch {
    return null;
  }
}

export function mergeSessionWithContext(
  session: SessionUser,
  ctx: SessionContextCookiePayload | null,
): SessionUser {
  if (!ctx) {
    return session;
  }

  // Pastikan cookie takmir_ctx milik user yang sama bila userId tersedia
  if (ctx.userId && ctx.userId !== session.userId) {
    return session;
  }

  return {
    ...session,
    role: ctx.effectiveRole
      ? ctx.effectiveRole.trim().toUpperCase()
      : session.role,
    platformRole: ctx.platformRole
      ? ctx.platformRole.trim().toUpperCase()
      : session.platformRole,
    isPlatformRole: ctx.isPlatformRole ?? session.isPlatformRole,
    isDemo: ctx.isDemo ?? session.isDemo,
    onboardingRequired: ctx.onboardingRequired ?? session.onboardingRequired,
    tenantId: ctx.tenantId ?? session.tenantId,
    tenantSlug: ctx.tenantSlug ?? session.tenantSlug,
    mosqueName: ctx.mosqueName ?? session.mosqueName,
    mosqueType: ctx.mosqueType ?? session.mosqueType,
    tenantStatus: ctx.tenantStatus ?? session.tenantStatus,
    planCode: ctx.planCode ?? session.planCode,
    subscriptionStatus: ctx.subscriptionStatus ?? session.subscriptionStatus,
    name: ctx.name ?? session.name,
    email: ctx.email ?? session.email,
  };
}

export function parseSessionCookie(
  rawValue: string,
  rawContextValue?: string | null,
): SessionUser | null {
  if (!rawValue || rawValue.trim().length === 0) {
    return null;
  }

  const trimmed = rawValue.trim();
  const parsedContext = parseContextCookie(rawContextValue);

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
      const base: SessionUser = {
        userId: parsed.userId,
        tenantId: parsed.tenantId || undefined,
        tenantSlug: parsed.tenantSlug || undefined,
        platformRole: parsed.platformRole || undefined,
        isPlatformRole: parsed.isPlatformRole,
        isDemo: parsed.isDemo ?? parsed.accessToken.startsWith("demo_v1."),
        onboardingRequired: parsed.onboardingRequired,
        mosqueName: parsed.mosqueName || undefined,
        mosqueType: parsed.mosqueType || undefined,
        tenantStatus: parsed.tenantStatus || undefined,
        planCode: parsed.planCode || undefined,
        subscriptionStatus: parsed.subscriptionStatus || undefined,
        role: parsed.role.trim().toUpperCase(),
        email: parsed.email,
        name: parsed.name,
        accessToken: parsed.accessToken,
        expiresAt: parsed.expiresAt,
        permissions: parsed.permissions,
      };
      return mergeSessionWithContext(base, parsedContext);
    } catch {
      return null;
    }
  }

  // Case 2: Raw JWT stored directly in session cookie
  const segments = trimmed.split(".");
  if (segments.length === 3 && segments[1] && !trimmed.startsWith("demo_v1.")) {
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
        plan_code?: string | null;
        planCode?: string | null;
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

      const base: SessionUser = {
        userId,
        tenantId:
          claims.tenant_id ??
          claims.tenantId ??
          claims.mosqueId ??
          claims.mosque_id ??
          undefined,
        tenantSlug: claims.tenant_slug ?? claims.tenantSlug ?? undefined,
        tenantStatus: claims.tenant_status ?? claims.tenantStatus ?? undefined,
        planCode: claims.plan_code ?? claims.planCode ?? undefined,
        subscriptionStatus:
          claims.subscription_status ?? claims.subscriptionStatus ?? undefined,
        role: claims.role.trim().toUpperCase(),
        platformRole: claims.role.trim().toUpperCase(),
        email: claims.email,
        name: claims.name,
        accessToken: trimmed,
        expiresAt: claims.exp,
      };
      return mergeSessionWithContext(base, parsedContext);
    } catch {
      return null;
    }
  }

  // Case 3: Demo opaque token (demo_v1.*) paired with takmir_ctx cookie
  if (trimmed.startsWith("demo_v1.") && parsedContext?.userId) {
    const role = (
      parsedContext.effectiveRole ??
      parsedContext.platformRole ??
      "STAFF"
    )
      .trim()
      .toUpperCase();
    const base: SessionUser = {
      userId: parsedContext.userId,
      tenantId: parsedContext.tenantId,
      tenantSlug: parsedContext.tenantSlug,
      role,
      platformRole: parsedContext.platformRole ?? role,
      isPlatformRole: parsedContext.isPlatformRole,
      isDemo: true,
      onboardingRequired: parsedContext.onboardingRequired,
      mosqueName: parsedContext.mosqueName,
      mosqueType: parsedContext.mosqueType,
      tenantStatus: parsedContext.tenantStatus,
      planCode: parsedContext.planCode,
      subscriptionStatus: parsedContext.subscriptionStatus,
      name: parsedContext.name,
      email: parsedContext.email,
      accessToken: trimmed,
    };
    return mergeSessionWithContext(base, parsedContext);
  }

  return null;
}

export async function getAuthContext(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(env.TAKMIR_SESSION_COOKIE_NAME);
    if (!sessionCookie?.value) {
      return null;
    }
    const contextCookie = cookieStore.get(TAKMIR_CTX_COOKIE_NAME);
    return parseSessionCookie(sessionCookie.value, contextCookie?.value);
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
