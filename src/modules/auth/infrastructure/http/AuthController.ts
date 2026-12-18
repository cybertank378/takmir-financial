import type { NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import type { ForgotPasswordUseCase } from "@/modules/auth/application/usecases/ForgotPasswordUseCase";
import type { LoginUseCase } from "@/modules/auth/application/usecases/LoginUseCase";
import type { LogoutUseCase } from "@/modules/auth/application/usecases/LogoutUseCase";
import type { RefreshTokenUseCase } from "@/modules/auth/application/usecases/RefreshTokenUseCase";
import type { RegisterTenantUseCase } from "@/modules/auth/application/usecases/RegisterTenantUseCase";
import type { ResetPasswordUseCase } from "@/modules/auth/application/usecases/ResetPasswordUseCase";
import type { VerifyEmailUseCase } from "@/modules/auth/application/usecases/VerifyEmailUseCase";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import { AuthMapper } from "@/modules/auth/domain/mappers/AuthMapper";
import {
  forgotPasswordSchema,
  loginSchema,
  registerTenantSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@/modules/auth/infrastructure/validators/auth.validator";
import { parseSessionCookie } from "@/security/AuthContext";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface AuthUseCases {
  loginUseCase: LoginUseCase;
  registerTenantUseCase: RegisterTenantUseCase;
  refreshTokenUseCase: RefreshTokenUseCase;
  logoutUseCase: LogoutUseCase;
  verifyEmailUseCase: VerifyEmailUseCase;
  forgotPasswordUseCase: ForgotPasswordUseCase;
  resetPasswordUseCase: ResetPasswordUseCase;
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

function isRawJwt(token?: string): boolean {
  return Boolean(token && token.split(".").length === 3);
}

function attachSessionCookie(
  response: NextResponse,
  session: AuthSession,
): NextResponse {
  const cookieValue = isRawJwt(session.accessToken)
    ? session.accessToken
    : AuthMapper.toCookiePayload(session);

  response.cookies.set(env.TAKMIR_SESSION_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(env.TAKMIR_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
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

    return attachSessionCookie(response, session);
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

    return attachSessionCookie(response, session);
  }

  public async refreshToken(req: Request): Promise<Response> {
    const rawCookie = readCookieValue(req, env.TAKMIR_SESSION_COOKIE_NAME);
    const parsedSession = rawCookie ? parseSessionCookie(rawCookie) : null;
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
      return clearSessionCookie(errRes);
    }

    const session = result.getValue();
    const response = HttpResultHandler.fromResult(
      Result.ok(AuthMapper.toPublicResponse(session)),
      { message: "Token berhasil diperbarui", status: 200 },
    );

    return attachSessionCookie(response, session);
  }

  public async logout(req: Request): Promise<Response> {
    const rawCookie = readCookieValue(req, env.TAKMIR_SESSION_COOKIE_NAME);
    const session = rawCookie ? parseSessionCookie(rawCookie) : null;

    await this.useCases.logoutUseCase.execute({
      accessToken: session?.accessToken,
    });

    const response = HttpResultHandler.fromResult(
      Result.ok({ loggedOut: true }),
      { message: "Logout berhasil", status: 200 },
    );

    return clearSessionCookie(response);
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
}
