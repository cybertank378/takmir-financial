import type {
  AuthSessionResponseDTO,
  BackendAuthPayload,
  BackendTenantSessionPayload,
} from "@/modules/auth/domain/dto/AuthResponseDTO";
import { AuthSession } from "@/modules/auth/domain/entities/AuthSession";

export const AuthMapper = {
  toDomain(payload: BackendAuthPayload, fallbackTenantSlug = ""): AuthSession {
    const userId =
      payload.userId ??
      payload.user_id ??
      payload.id ??
      payload.user?.user_id ??
      payload.user?.id ??
      "";
    const tenantId =
      payload.tenant?.tenant_id ??
      payload.tenant?.tenantId ??
      payload.tenant?.id ??
      payload.tenantId ??
      payload.tenant_id ??
      payload.mosqueId ??
      payload.mosque_id ??
      payload.user?.tenant_id ??
      payload.user?.mosqueId ??
      payload.user?.mosque_id ??
      "";
    const rawPlatformRole = (
      payload.platformRole ??
      payload.platform_role ??
      payload.role ??
      payload.user?.role ??
      "STAFF"
    )
      .trim()
      .toUpperCase();
    const platformRole =
      rawPlatformRole === "LTMNU_ADMIN" ||
      rawPlatformRole === "ADMIN LTMNU" ||
      rawPlatformRole === "LTMNU ADMIN"
        ? "ADMIN_LTMNU"
        : rawPlatformRole;
    const rawRole = (
      payload.effectiveRole ??
      payload.effective_role ??
      payload.role ??
      payload.user?.role ??
      platformRole
    )
      .trim()
      .toUpperCase();
    const role =
      rawRole === "LTMNU_ADMIN" ||
      rawRole === "ADMIN LTMNU" ||
      rawRole === "LTMNU ADMIN"
        ? "ADMIN_LTMNU"
        : rawRole;
    const isPlatformRole =
      payload.isPlatformRole ??
      payload.is_platform_role ??
      (role === "SUPER_ADMIN" || role === "ADMIN_LTMNU");
    const accessToken = payload.accessToken ?? payload.access_token ?? "";
    const isDemo = Boolean(
      payload.isDemo ?? payload.is_demo ?? accessToken.startsWith("demo_v1."),
    );
    const onboardingRequired = Boolean(
      payload.onboardingRequired ?? payload.onboarding_required ?? false,
    );
    const tenantSlug =
      payload.tenant?.slug ??
      payload.tenantSlug ??
      payload.tenant_slug ??
      payload.user?.tenant_slug ??
      (isPlatformRole && !tenantId ? "" : fallbackTenantSlug);
    const mosqueName =
      payload.tenant?.mosque_name ??
      payload.tenant?.mosqueName ??
      payload.tenant?.name ??
      payload.mosqueName ??
      payload.mosque_name ??
      null;
    const mosqueType =
      payload.tenant?.mosque_type ??
      payload.tenant?.mosqueType ??
      payload.mosqueType ??
      payload.mosque_type ??
      null;
    const tenantStatus =
      payload.tenant?.status ??
      payload.tenantStatus ??
      payload.tenant_status ??
      null;
    const planCode =
      payload.tenant?.plan_code ??
      payload.tenant?.planCode ??
      payload.planCode ??
      payload.plan_code ??
      null;
    const subscriptionStatus =
      payload.tenant?.subscription_status ??
      payload.tenant?.subscriptionStatus ??
      payload.subscriptionStatus ??
      payload.subscription_status ??
      null;
    const fullName =
      payload.fullName ??
      payload.full_name ??
      payload.name ??
      payload.user?.fullName ??
      payload.user?.full_name ??
      payload.user?.name ??
      "";
    const email = payload.email ?? payload.user?.email ?? "";
    const refreshToken = payload.refreshToken ?? payload.refresh_token;
    const expiresAt = payload.expiresAt ?? payload.expires_at;

    return AuthSession.create({
      id: userId,
      userId,
      tenantId,
      tenantSlug,
      role,
      platformRole,
      isPlatformRole,
      isDemo,
      onboardingRequired,
      mosqueName,
      mosqueType,
      tenantStatus,
      planCode,
      subscriptionStatus,
      fullName,
      email,
      accessToken,
      refreshToken,
      expiresAt,
    });
  },

  mergeTenantSession(
    base: AuthSession,
    enrichment: BackendTenantSessionPayload,
  ): AuthSession {
    const role = (
      enrichment.effective_role ??
      enrichment.effectiveRole ??
      base.role
    )
      .trim()
      .toUpperCase();
    const platformRole = (
      enrichment.platform_role ??
      enrichment.platformRole ??
      base.platformRole
    )
      .trim()
      .toUpperCase();
    const isPlatformRole =
      enrichment.is_platform_role ??
      enrichment.isPlatformRole ??
      (role === "SUPER_ADMIN" || role === "ADMIN_LTMNU");
    const onboardingRequired =
      enrichment.onboarding_required ??
      enrichment.onboardingRequired ??
      base.onboardingRequired;
    const tenant = enrichment.tenant;
    const tenantId =
      tenant?.tenant_id ?? tenant?.tenantId ?? tenant?.id ?? base.tenantId;
    const tenantSlug = tenant?.slug ?? base.tenantSlug;
    const mosqueName =
      tenant?.mosque_name ??
      tenant?.mosqueName ??
      tenant?.name ??
      base.mosqueName;
    const mosqueType =
      tenant?.mosque_type ?? tenant?.mosqueType ?? base.mosqueType;
    const tenantStatus = tenant?.status ?? base.tenantStatus;
    const planCode = tenant?.plan_code ?? tenant?.planCode ?? base.planCode;
    const subscriptionStatus =
      tenant?.subscription_status ??
      tenant?.subscriptionStatus ??
      base.subscriptionStatus;

    return AuthSession.create({
      id: enrichment.user_id ?? enrichment.userId ?? base.userId,
      userId: enrichment.user_id ?? enrichment.userId ?? base.userId,
      tenantId: tenantId ?? "",
      tenantSlug: tenantSlug ?? "",
      role,
      platformRole,
      isPlatformRole,
      isDemo: base.isDemo,
      onboardingRequired,
      mosqueName,
      mosqueType,
      tenantStatus,
      planCode,
      subscriptionStatus,
      fullName:
        enrichment.full_name ??
        enrichment.fullName ??
        enrichment.name ??
        base.fullName,
      email: enrichment.email ?? base.email,
      accessToken: base.accessToken,
      refreshToken: base.refreshToken,
      expiresAt: base.expiresAt,
    });
  },

  toPublicResponse(session: AuthSession): AuthSessionResponseDTO {
    return {
      user: {
        userId: session.userId,
        tenantId: session.tenantId,
        tenantSlug: session.tenantSlug,
        role: session.role,
        platformRole: session.platformRole,
        isPlatformRole: session.isPlatformRole,
        isDemo: session.isDemo,
        onboardingRequired: session.onboardingRequired,
        mosqueName: session.mosqueName,
        mosqueType: session.mosqueType,
        tenantStatus: session.tenantStatus,
        planCode: session.planCode,
        subscriptionStatus: session.subscriptionStatus,
        fullName: session.fullName,
        email: session.email,
      },
      ...(session.expiresAt !== undefined
        ? { expiresAt: session.expiresAt }
        : {}),
    };
  },

  toCookiePayload(session: AuthSession): string {
    return JSON.stringify({
      userId: session.userId,
      tenantId: session.tenantId,
      tenantSlug: session.tenantSlug,
      role: session.role,
      platformRole: session.platformRole,
      isPlatformRole: session.isPlatformRole,
      isDemo: session.isDemo,
      onboardingRequired: session.onboardingRequired,
      mosqueName: session.mosqueName,
      mosqueType: session.mosqueType,
      tenantStatus: session.tenantStatus,
      planCode: session.planCode,
      subscriptionStatus: session.subscriptionStatus,
      name: session.fullName,
      email: session.email,
      accessToken: session.accessToken,
      ...(session.refreshToken ? { refreshToken: session.refreshToken } : {}),
      ...(session.expiresAt !== undefined
        ? { expiresAt: session.expiresAt }
        : {}),
    });
  },

  toContextCookiePayload(session: AuthSession): string {
    return JSON.stringify({
      userId: session.userId,
      effectiveRole: session.role,
      platformRole: session.platformRole,
      isPlatformRole: session.isPlatformRole,
      isDemo: session.isDemo,
      onboardingRequired: session.onboardingRequired,
      tenantId: session.tenantId || undefined,
      tenantSlug: session.tenantSlug || undefined,
      mosqueName: session.mosqueName ?? undefined,
      mosqueType: session.mosqueType ?? undefined,
      tenantStatus: session.tenantStatus ?? undefined,
      planCode: session.planCode ?? undefined,
      subscriptionStatus: session.subscriptionStatus ?? undefined,
      name: session.fullName || undefined,
      email: session.email || undefined,
    });
  },
};
