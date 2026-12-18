import type {
  AuthSessionResponseDTO,
  BackendAuthPayload,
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
      payload.tenantId ??
      payload.tenant_id ??
      payload.mosqueId ??
      payload.mosque_id ??
      payload.user?.tenant_id ??
      payload.user?.mosqueId ??
      payload.user?.mosque_id ??
      "";
    const role = (payload.role ?? payload.user?.role ?? "STAFF")
      .trim()
      .toUpperCase();
    const isPlatformAdmin = role === "SUPER_ADMIN" || role === "ADMIN_LTMNU";
    const tenantSlug =
      payload.tenantSlug ??
      payload.tenant_slug ??
      payload.user?.tenant_slug ??
      (isPlatformAdmin && !tenantId ? "" : fallbackTenantSlug);
    const fullName =
      payload.fullName ??
      payload.full_name ??
      payload.name ??
      payload.user?.fullName ??
      payload.user?.full_name ??
      payload.user?.name ??
      "";
    const email = payload.email ?? payload.user?.email ?? "";
    const accessToken = payload.accessToken ?? payload.access_token ?? "";
    const refreshToken = payload.refreshToken ?? payload.refresh_token;
    const expiresAt = payload.expiresAt ?? payload.expires_at;

    return AuthSession.create({
      id: userId,
      userId,
      tenantId,
      tenantSlug,
      role,
      fullName,
      email,
      accessToken,
      refreshToken,
      expiresAt,
    });
  },

  toPublicResponse(session: AuthSession): AuthSessionResponseDTO {
    return {
      user: {
        userId: session.userId,
        tenantId: session.tenantId,
        tenantSlug: session.tenantSlug,
        role: session.role,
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
      name: session.fullName,
      email: session.email,
      accessToken: session.accessToken,
      ...(session.refreshToken ? { refreshToken: session.refreshToken } : {}),
      ...(session.expiresAt !== undefined
        ? { expiresAt: session.expiresAt }
        : {}),
    });
  },
};
