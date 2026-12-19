import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import { CONSTANTS_API } from "@/libs/constants/api";
import { REQUEST_ID_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
  ChangePasswordRequestDTO,
  DemoLoginRequestDTO,
  DemoPersonaKey,
  ForgotPasswordRequestDTO,
  LoginRequestDTO,
  LogoutRequestDTO,
  RefreshTokenRequestDTO,
  RegisterTenantRequestDTO,
  ResetPasswordRequestDTO,
  VerifyEmailRequestDTO,
} from "@/modules/auth/domain/dto/AuthRequestDTO";
import type {
  AuthMessageResponseDTO,
  BackendAuthPayload,
  BackendTenantSessionPayload,
  DemoPersonaDTO,
  PublicTenantIdentityDTO,
} from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { AuthMapper } from "@/modules/auth/domain/mappers/AuthMapper";

interface GatewayEnvelope<T> {
  ok?: boolean;
  success?: boolean;
  code?: string;
  message?: string;
  data?: T;
  fieldErrors?: Record<string, string[]>;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

function extractSessionCookieToken(
  headers: Headers | undefined,
  cookieName: string,
): string | undefined {
  if (!headers) {
    return undefined;
  }
  const setCookieValues =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : headers.get("set-cookie")
        ? [headers.get("set-cookie") as string]
        : [];

  for (const raw of setCookieValues) {
    const firstPart = raw.split(";")[0]?.trim();
    if (!firstPart) continue;
    const eqIndex = firstPart.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = firstPart.slice(0, eqIndex).trim();
    if (name === cookieName) {
      const value = firstPart.slice(eqIndex + 1).trim();
      return value ? decodeURIComponent(value) : undefined;
    }
  }
  return undefined;
}

function extractRetryAfterSeconds(headers: Headers | undefined): number | null {
  const raw = headers?.get("retry-after")?.trim();
  if (!raw) {
    return null;
  }
  const asInt = Number.parseInt(raw, 10);
  if (Number.isFinite(asInt) && asInt >= 0) {
    return asInt;
  }
  const parsedDate = Date.parse(raw);
  if (!Number.isNaN(parsedDate)) {
    return Math.max(0, Math.ceil((parsedDate - Date.now()) / 1000));
  }
  return null;
}

export class AuthRepository implements IAuthRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private buildHeaders(
    extraHeaders?: Record<string, string>,
    includeTenantSlug = false,
  ): Record<string, string> {
    const ctx = getRequestContext();
    const tenantSlug = includeTenantSlug
      ? (ctx?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG)
      : undefined;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(tenantSlug ? { [TENANT_SLUG_HEADER]: tenantSlug } : {}),
      ...extraHeaders,
    };
    return headers;
  }

  private async requestGateway<T>(
    method: "GET" | "POST",
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
    includeTenantSlug = false,
  ): Promise<Result<{ payload: T; sessionCookieToken?: string }, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: this.buildHeaders(extraHeaders, includeTenantSlug),
        ...(method === "POST" ? { body: JSON.stringify(body ?? {}) } : {}),
        cache: "no-store",
      });

      const rawText = await response.text();
      let parsed: GatewayEnvelope<T> | null = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText) as GatewayEnvelope<T>;
        } catch {
          parsed = null;
        }
      }

      if (!response.ok) {
        const baseDetails = parsed?.error?.details ?? parsed?.fieldErrors;
        const retryAfterSeconds =
          response.status === 429
            ? extractRetryAfterSeconds(response.headers)
            : null;
        const details =
          retryAfterSeconds !== null
            ? {
                ...(typeof baseDetails === "object" && baseDetails !== null
                  ? (baseDetails as Record<string, unknown>)
                  : {}),
                retryAfterSeconds,
              }
            : baseDetails;

        return Result.fail(
          new ApiError(
            parsed?.error?.message ||
              parsed?.message ||
              response.statusText ||
              "Permintaan auth gagal",
            {
              code: parsed?.error?.code ?? parsed?.code ?? "ERR_AUTH_GATEWAY",
              statusCode: response.status,
              details,
            },
          ),
        );
      }

      const payload =
        parsed && "data" in parsed && parsed.data !== undefined
          ? parsed.data
          : ((parsed ?? {}) as T);
      const sessionCookieToken = extractSessionCookieToken(
        response.headers,
        env.TAKMIR_SESSION_COOKIE_NAME,
      );

      return Result.ok({ payload, sessionCookieToken });
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan autentikasi", {
          code: "ERR_AUTH_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async getTenantSession(
    accessToken: string,
  ): Promise<Result<BackendTenantSessionPayload, AppError>> {
    const res = await this.requestGateway<BackendTenantSessionPayload>(
      "GET",
      CONSTANTS_API.TENANTS.SESSION,
      undefined,
      {
        Authorization: `Bearer ${accessToken}`,
        Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${accessToken}`,
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok(res.getValue().payload);
  }

  public async login(
    dto: LoginRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const identifier = (dto.identifier ?? dto.email ?? "").trim();
    const res = await this.requestGateway<BackendAuthPayload>(
      "POST",
      CONSTANTS_API.AUTH.LOGIN,
      {
        identifier,
        password: dto.password,
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const { payload, sessionCookieToken } = res.getValue();
    const token =
      sessionCookieToken ?? payload.accessToken ?? payload.access_token ?? "";
    const enrichedPayload: BackendAuthPayload = {
      ...payload,
      ...(token ? { accessToken: token } : {}),
    };
    const ctx = getRequestContext();
    let session = AuthMapper.toDomain(
      enrichedPayload,
      ctx?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG ?? "",
    );

    // Enrich dengan effective_role, onboarding_required, dan metadata tenant dari /api/v1/tenants/session
    if (token) {
      const tenantSessionRes = await this.getTenantSession(token);
      if (tenantSessionRes.isSuccess) {
        session = AuthMapper.mergeTenantSession(
          session,
          tenantSessionRes.getValue(),
        );
      }
    }

    return Result.ok(session);
  }

  public async registerTenant(
    dto: RegisterTenantRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const res = await this.requestGateway<BackendAuthPayload>(
      "POST",
      CONSTANTS_API.AUTH.REGISTER_TENANT,
      {
        slug: dto.tenantSlug,
        mosque_name: dto.mosqueName,
        tenant_slug: dto.tenantSlug,
        full_name: dto.fullName,
        email: dto.email,
        password: dto.password,
        ...(dto.phone ? { phone: dto.phone } : {}),
      },
      { [TENANT_SLUG_HEADER]: dto.tenantSlug },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const { payload, sessionCookieToken } = res.getValue();
    const enrichedPayload: BackendAuthPayload = {
      ...payload,
      ...(sessionCookieToken && !payload.accessToken && !payload.access_token
        ? { accessToken: sessionCookieToken }
        : {}),
    };
    return Result.ok(AuthMapper.toDomain(enrichedPayload, dto.tenantSlug));
  }

  public async refreshToken(
    dto: RefreshTokenRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const res = await this.requestGateway<BackendAuthPayload>(
      "POST",
      CONSTANTS_API.AUTH.REFRESH,
      { refresh_token: dto.refreshToken },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const { payload, sessionCookieToken } = res.getValue();
    const enrichedPayload: BackendAuthPayload = {
      ...payload,
      ...(sessionCookieToken && !payload.accessToken && !payload.access_token
        ? { accessToken: sessionCookieToken }
        : {}),
    };
    const ctx = getRequestContext();
    return Result.ok(
      AuthMapper.toDomain(
        enrichedPayload,
        ctx?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG ?? "",
      ),
    );
  }

  public async logout(dto: LogoutRequestDTO): Promise<Result<void, AppError>> {
    const extraHeaders = dto.accessToken
      ? {
          Authorization: `Bearer ${dto.accessToken}`,
          Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${dto.accessToken}`,
        }
      : undefined;

    const res = await this.requestGateway<unknown>(
      "POST",
      CONSTANTS_API.AUTH.LOGOUT,
      dto.refreshToken ? { refresh_token: dto.refreshToken } : {},
      extraHeaders,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok(undefined);
  }

  public async verifyEmail(
    dto: VerifyEmailRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const otp = dto.otp ?? dto.token ?? "";
    const res = await this.requestGateway<{ message?: string }>(
      "POST",
      CONSTANTS_API.AUTH.VERIFY_EMAIL,
      {
        ...(dto.email ? { email: dto.email } : {}),
        otp,
        ...(dto.token ? { token: dto.token } : {}),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message: res.getValue().payload.message ?? "Email berhasil diverifikasi.",
    });
  }

  public async forgotPassword(
    dto: ForgotPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const res = await this.requestGateway<{ message?: string }>(
      "POST",
      CONSTANTS_API.AUTH.FORGOT_PASSWORD,
      { email: dto.email },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message:
        res.getValue().payload.message ??
        "Tautan reset password telah dikirim ke email Anda.",
    });
  }

  public async resetPassword(
    dto: ResetPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const otp = dto.otp ?? dto.token ?? "";
    const res = await this.requestGateway<{ message?: string }>(
      "POST",
      CONSTANTS_API.AUTH.RESET_PASSWORD,
      {
        ...(dto.email ? { email: dto.email } : {}),
        otp,
        ...(dto.token ? { token: dto.token } : {}),
        new_password: dto.newPassword,
        ...(dto.confirmPassword
          ? { confirm_password: dto.confirmPassword }
          : {}),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message:
        res.getValue().payload.message ?? "Password berhasil diperbarui.",
    });
  }

  public async changePassword(
    dto: ChangePasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const extraHeaders = dto.accessToken
      ? {
          Authorization: `Bearer ${dto.accessToken}`,
          Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${dto.accessToken}`,
        }
      : undefined;

    const res = await this.requestGateway<{ message?: string }>(
      "POST",
      CONSTANTS_API.AUTH.CHANGE_PASSWORD,
      {
        current_password: dto.currentPassword,
        new_password: dto.newPassword,
        confirm_password: dto.confirmPassword,
      },
      extraHeaders,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message:
        res.getValue().payload.message ?? "Kata sandi berhasil diperbarui.",
    });
  }

  public async getPublicTenantIdentity(
    slug: string,
  ): Promise<Result<PublicTenantIdentityDTO | null, AppError>> {
    const res = await this.requestGateway<{
      slug?: string;
      mosque_name?: string;
      mosqueName?: string;
      name?: string;
      mosque_type?: string | null;
      mosqueType?: string | null;
      region?: string | null;
      address?: string | null;
      public_transparency_enabled?: boolean;
      publicTransparencyEnabled?: boolean;
    }>("GET", CONSTANTS_API.PUBLIC.TENANT_IDENTITY(slug));

    if (res.isFailure) {
      const err = res.getError();
      if (err.statusCode === 404) {
        return Result.ok(null);
      }
      return Result.fail(err);
    }

    const data = res.getValue().payload;
    if (!data || (!data.mosque_name && !data.mosqueName && !data.name)) {
      return Result.ok(null);
    }

    return Result.ok({
      slug: data.slug ?? slug,
      mosqueName: data.mosque_name ?? data.mosqueName ?? data.name ?? slug,
      mosqueType: data.mosque_type ?? data.mosqueType ?? null,
      region: data.region ?? null,
      address: data.address ?? null,
      publicTransparencyEnabled: Boolean(
        data.public_transparency_enabled ??
          data.publicTransparencyEnabled ??
          true,
      ),
    });
  }

  public async getDemoPersonas(): Promise<Result<DemoPersonaDTO[], AppError>> {
    interface RawDemoPersona {
      persona?: string;
      key?: string;
      label?: string;
      role?: string;
      effective_role?: string;
      workspace?: string;
      is_platform_role?: boolean;
      account_name?: string;
      accountName?: string;
      full_name?: string;
      name?: string;
      description?: string;
      mosque_name?: string | null;
      mosqueName?: string | null;
      tenant_slug?: string | null;
      tenantSlug?: string | null;
    }

    const res = await this.requestGateway<
      | RawDemoPersona[]
      | { items?: RawDemoPersona[]; personas?: RawDemoPersona[] }
    >("GET", CONSTANTS_API.AUTH.DEMO_PERSONAS);

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const raw = res.getValue().payload;
    const list = Array.isArray(raw) ? raw : (raw?.items ?? raw?.personas ?? []);

    const mapped: DemoPersonaDTO[] = list.map((item) => {
      const roleKey = (
        item.persona ??
        item.key ??
        item.effective_role ??
        item.role ??
        "STAFF"
      )
        .trim()
        .toUpperCase() as DemoPersonaKey;
      const isPlatform =
        item.workspace?.toUpperCase() === "PLATFORM" ||
        Boolean(item.is_platform_role) ||
        roleKey === "SUPER_ADMIN" ||
        roleKey === "ADMIN_LTMNU";

      return {
        persona: roleKey,
        label: item.label ?? roleKey,
        role: roleKey,
        workspace: isPlatform ? "PLATFORM" : "TENANT",
        accountName:
          item.account_name ??
          item.accountName ??
          item.full_name ??
          item.name ??
          item.label ??
          roleKey,
        description: item.description ?? "",
        mosqueName: item.mosque_name ?? item.mosqueName ?? null,
        tenantSlug: item.tenant_slug ?? item.tenantSlug ?? null,
      };
    });

    return Result.ok(mapped);
  }

  public async demoLogin(
    dto: DemoLoginRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const res = await this.requestGateway<BackendAuthPayload>(
      "POST",
      CONSTANTS_API.AUTH.DEMO_LOGIN,
      { persona: dto.persona },
    );

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const { payload, sessionCookieToken } = res.getValue();
    const fallbackSlug = getRequestContext()?.tenantSlug ?? "";
    const mergedPayload: BackendAuthPayload = {
      ...payload,
      isDemo: true,
      accessToken:
        payload.accessToken ?? payload.access_token ?? sessionCookieToken ?? "",
    };

    return Result.ok(AuthMapper.toDomain(mergedPayload, fallbackSlug));
  }
}
