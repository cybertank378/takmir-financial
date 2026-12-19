import type { NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { AppError } from "@/core/errors/AppError";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type { ChangePasswordUseCase } from "@/modules/auth/application/usecases/ChangePasswordUseCase";
import type { DemoLoginUseCase } from "@/modules/auth/application/usecases/DemoLoginUseCase";
import type { ForgotPasswordUseCase } from "@/modules/auth/application/usecases/ForgotPasswordUseCase";
import type { GetCurrentSessionUseCase } from "@/modules/auth/application/usecases/GetCurrentSessionUseCase";
import type { GetDemoPersonasUseCase } from "@/modules/auth/application/usecases/GetDemoPersonasUseCase";
import type { GetTenantContextUseCase } from "@/modules/auth/application/usecases/GetTenantContextUseCase";
import type { LoginUseCase } from "@/modules/auth/application/usecases/LoginUseCase";
import type { LogoutUseCase } from "@/modules/auth/application/usecases/LogoutUseCase";
import type { RefreshTokenUseCase } from "@/modules/auth/application/usecases/RefreshTokenUseCase";
import type { RegisterTenantUseCase } from "@/modules/auth/application/usecases/RegisterTenantUseCase";
import type { ResetPasswordUseCase } from "@/modules/auth/application/usecases/ResetPasswordUseCase";
import type { VerifyEmailUseCase } from "@/modules/auth/application/usecases/VerifyEmailUseCase";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import { AuthMapper } from "@/modules/auth/domain/mappers/AuthMapper";
import {
  changePasswordSchema,
  demoLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  registerTenantSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@/modules/auth/infrastructure/validators/auth.validator";
import {
  parseSessionCookie,
  requireAuthContext,
  TAKMIR_CTX_COOKIE_NAME,
} from "@/security/AuthContext";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface AuthUseCases {
  loginUseCase: LoginUseCase;
  registerTenantUseCase: RegisterTenantUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  logoutUseCase: LogoutUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  forgotPasswordUseCase: ForgotPasswordUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
  changePasswordUseCase?: ChangePasswordUseCase;
  getCurrentSessionUseCase?: GetCurrentSessionUseCase;
  getTenantContextUseCase?: GetTenantContextUseCase;
  getDemoPersonasUseCase?: GetDemoPersonasUseCase;
  demoLoginUseCase?: DemoLoginUseCase;
}

function isDemoModeEnabled(): boolean {
  const runtimeFlag = process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED?.trim();
  if (runtimeFlag === "true" || runtimeFlag === "false") {
    return runtimeFlag === "true";
  }
  return env.NEXT_PUBLIC_DEMO_MODE_ENABLED === "true";
}

function readCookieValue(req: Request, cookieName: string): string | undefined {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) {
    return undefined;
  }

  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.split("=");
    if (rawKey?.trim() === cookieName) {
      const value = rest.join("=").trim();
      return value ? decodeURIComponent(value) : undefined;
    }
  }

  return undefined;
}

function isDirectSessionToken(token?: string): boolean {
  return Boolean(
    token && (token.split(".").length === 3 || token.startsWith("demo_v1.")),
  );
}

function attachSessionCookies(
  response: NextResponse,
  session: AuthSession,
): NextResponse {
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };

  const sessionCookieValue = isDirectSessionToken(session.accessToken)
    ? session.accessToken
    : AuthMapper.toCookiePayload(session);

  response.cookies.set(
    env.TAKMIR_SESSION_COOKIE_NAME,
    sessionCookieValue,
    cookieOptions,
  );
  response.cookies.set(
    TAKMIR_CTX_COOKIE_NAME,
    AuthMapper.toContextCookiePayload(session),
    cookieOptions,
  );
  return response;
}

function attachContextCookie(
  response: NextResponse,
  session: AuthSession,
): NextResponse {
  response.cookies.set(
    TAKMIR_CTX_COOKIE_NAME,
    AuthMapper.toContextCookiePayload(session),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
  );
  return response;
}

function clearSessionCookies(response: NextResponse): NextResponse {
  const expiredOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };

  response.cookies.set(env.TAKMIR_SESSION_COOKIE_NAME, "", expiredOptions);
  response.cookies.set(TAKMIR_CTX_COOKIE_NAME, "", expiredOptions);
  return response;
}

export class AuthController extends BaseController {
  constructor(private readonly useCases: AuthUseCases) {
    super();
  }

  public async login(req: Request): Promise<Response> {
    const parsed = await parseRequestBody(req, loginSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.loginUseCase.execute(parsed.getValue());
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const session = result.getValue();
    const response = HttpResultHandler.fromResult(
      Result.ok(AuthMapper.toPublicResponse(session)),
      { message: "Login berhasil", status: 200 },
    );

    return attachSessionCookies(response, session);
  }

  public async register(req: Request): Promise<Response> {
    const parsed = await parseRequestBody(req, registerTenantSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.registerTenantUseCase.execute(
      parsed.getValue(),
    );
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const session = result.getValue();
    const response = HttpResultHandler.fromResult(
      Result.ok(AuthMapper.toPublicResponse(session)),
      { message: "Registrasi masjid berhasil", status: 201 },
    );

    return attachSessionCookies(response, session);
  }

  public async refreshToken(req: Request): Promise<Response> {
    const rawCookie = readCookieValue(req, env.TAKMIR_SESSION_COOKIE_NAME);
    const rawCtxCookie = readCookieValue(req, TAKMIR_CTX_COOKIE_NAME);
    const parsedSession = rawCookie
      ? parseSessionCookie(rawCookie, rawCtxCookie)
      : null;
    const refreshTokenFromCookie = (
      parsedSession as (typeof parsedSession & { refreshToken?: string }) | null
    )?.refreshToken;

    let refreshToken = refreshTokenFromCookie ?? "";
    if (!refreshToken && rawCookie?.trim().startsWith("{")) {
      try {
        const json = JSON.parse(rawCookie) as { refreshToken?: string };
        refreshToken = json.refreshToken ?? "";
      } catch {
        refreshToken = "";
      }
    }

    const result = await this.useCases.refreshTokenUseCase.execute({
      refreshToken,
    });
    if (result.isFailure) {
      const errRes = HttpResultHandler.fromError(result.getError());
      return clearSessionCookies(errRes);
    }

    const session = result.getValue();
    const response = HttpResultHandler.fromResult(
      Result.ok(AuthMapper.toPublicResponse(session)),
      { message: "Token berhasil diperbarui", status: 200 },
    );

    return attachSessionCookies(response, session);
  }

  public async logout(req: Request): Promise<Response> {
    const rawCookie = readCookieValue(req, env.TAKMIR_SESSION_COOKIE_NAME);
    const rawCtxCookie = readCookieValue(req, TAKMIR_CTX_COOKIE_NAME);
    const session = rawCookie
      ? parseSessionCookie(rawCookie, rawCtxCookie)
      : null;

    await this.useCases.logoutUseCase.execute({
      accessToken: session?.accessToken,
    });

    const response = HttpResultHandler.fromResult(
      Result.ok({ loggedOut: true }),
      { message: "Logout berhasil", status: 200 },
    );

    return clearSessionCookies(response);
  }

  public async me(_req: Request): Promise<Response> {
    const authResult = await requireAuthContext();
    if (authResult.isFailure) {
      return HttpResultHandler.fromError(authResult.getError());
    }

    const current = authResult.getValue();
    if (!this.useCases.getCurrentSessionUseCase) {
      return HttpResultHandler.fromResult(
        Result.ok({
          user: {
            userId: current.userId,
            tenantId: current.tenantId ?? "",
            tenantSlug: current.tenantSlug ?? "",
            role: current.role,
            platformRole: current.platformRole ?? current.role,
            isPlatformRole: Boolean(current.isPlatformRole),
            isDemo: Boolean(current.isDemo),
            onboardingRequired: Boolean(current.onboardingRequired),
            mosqueName: current.mosqueName ?? null,
            mosqueType: current.mosqueType ?? null,
            tenantStatus: current.tenantStatus ?? null,
            planCode: current.planCode ?? null,
            subscriptionStatus: current.subscriptionStatus ?? null,
            fullName: current.name ?? "",
            email: current.email ?? "",
          },
          ...(current.expiresAt !== undefined
            ? { expiresAt: current.expiresAt }
            : {}),
        }),
        { message: "Sesi aktif valid" },
      );
    }

    const refreshed =
      await this.useCases.getCurrentSessionUseCase.execute(current);
    if (refreshed.isFailure) {
      return HttpResultHandler.fromError(refreshed.getError());
    }

    const session = refreshed.getValue();
    const response = HttpResultHandler.fromResult(
      Result.ok(AuthMapper.toPublicResponse(session)),
      { message: "Sesi aktif valid", status: 200 },
    );
    return attachContextCookie(response, session);
  }

  public async verifyEmail(req: Request): Promise<Response> {
    const parsed = await parseRequestBody(req, verifyEmailSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.verifyEmailUseCase.execute(
      parsed.getValue(),
    );
    return HttpResultHandler.fromResult(result, {
      message: "Email berhasil diverifikasi",
    });
  }

  public async forgotPassword(req: Request): Promise<Response> {
    const parsed = await parseRequestBody(req, forgotPasswordSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.forgotPasswordUseCase.execute(
      parsed.getValue(),
    );
    return HttpResultHandler.fromResult(result, {
      message: "Permintaan reset password berhasil dikirim",
    });
  }

  public async resetPassword(req: Request): Promise<Response> {
    const parsed = await parseRequestBody(req, resetPasswordSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.resetPasswordUseCase.execute(
      parsed.getValue(),
    );
    return HttpResultHandler.fromResult(result, {
      message: "Password berhasil diperbarui",
    });
  }

  public async changePassword(req: Request): Promise<Response> {
    const authResult = await requireAuthContext();
    if (authResult.isFailure) {
      return HttpResultHandler.fromError(authResult.getError());
    }

    const parsed = await parseRequestBody(req, changePasswordSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    if (!this.useCases.changePasswordUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan ubah kata sandi belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    const result = await this.useCases.changePasswordUseCase.execute({
      ...parsed.getValue(),
      accessToken: authResult.getValue().accessToken,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Kata sandi berhasil diperbarui",
    });
  }

  public async getTenantContext(req: Request): Promise<Response> {
    if (!this.useCases.getTenantContextUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan konteks tenant belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    const url = new URL(req.url);
    const querySlug = url.searchParams.get("slug")?.trim() ?? "";
    const headerSlug = req.headers.get(TENANT_SLUG_HEADER)?.trim() ?? "";
    const ctxSlug = getRequestContext()?.tenantSlug ?? "";
    const slug = querySlug || headerSlug || ctxSlug;

    const result = await this.useCases.getTenantContextUseCase.execute(slug);
    return HttpResultHandler.fromResult(result, {
      message: "Konteks identitas masjid berhasil diambil",
    });
  }

  public async demoPersonas(): Promise<Response> {
    if (!isDemoModeEnabled()) {
      return HttpResultHandler.fromError(
        new AppError("Mode demo tidak diaktifkan", {
          code: "ERR_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    if (!this.useCases.getDemoPersonasUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan persona demo belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    const result = await this.useCases.getDemoPersonasUseCase.execute();
    return HttpResultHandler.fromResult(result, {
      message: "Daftar persona demo berhasil diambil",
      status: 200,
    });
  }

  public async demoLogin(req: Request): Promise<Response> {
    if (!isDemoModeEnabled()) {
      return HttpResultHandler.fromError(
        new AppError("Mode demo tidak diaktifkan", {
          code: "ERR_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    const parsed = await parseRequestBody(req, demoLoginSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    if (!this.useCases.demoLoginUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan login demo belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    const result = await this.useCases.demoLoginUseCase.execute(
      parsed.getValue(),
    );
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const session = result.getValue();
    const response = HttpResultHandler.fromResult(
      Result.ok(AuthMapper.toPublicResponse(session)),
      { message: "Login demo berhasil", status: 200 },
    );

    return attachSessionCookies(response, session);
  }
}
