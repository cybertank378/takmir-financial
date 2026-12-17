import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import { CONSTANTS_API } from "@/libs/constants/api";
import { REQUEST_ID_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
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
} from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { AuthMapper } from "@/modules/auth/domain/mappers/AuthMapper";

interface GatewayEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
  error?: {
    code?: string;
    details?: unknown;
  };
}

export class AuthRepository implements IAuthRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private buildHeaders(
    extraHeaders?: Record<string, string>,
  ): Record<string, string> {
    const ctx = getRequestContext();
    const tenantSlug = ctx?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(tenantSlug ? { [TENANT_SLUG_HEADER]: tenantSlug } : {}),
      ...extraHeaders,
    };
    return headers;
  }

  private async postGateway<T>(
    path: string,
    body: unknown,
    extraHeaders?: Record<string, string>,
  ): Promise<Result<T, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: this.buildHeaders(extraHeaders),
        body: JSON.stringify(body),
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
        return Result.fail(
          new ApiError(
            parsed?.message || response.statusText || "Permintaan auth gagal",
            {
              code: parsed?.error?.code ?? "ERR_AUTH_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      const payload =
        parsed && "data" in parsed && parsed.data !== undefined
          ? parsed.data
          : ((parsed ?? {}) as T);

      return Result.ok(payload);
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

  public async login(
    dto: LoginRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const res = await this.postGateway<BackendAuthPayload>(
      CONSTANTS_API.AUTH.LOGIN,
      dto,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const ctx = getRequestContext();
    return Result.ok(
      AuthMapper.toDomain(
        res.getValue(),
        ctx?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG ?? "",
      ),
    );
  }

  public async registerTenant(
    dto: RegisterTenantRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const res = await this.postGateway<BackendAuthPayload>(
      CONSTANTS_API.AUTH.REGISTER_TENANT,
      {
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
    return Result.ok(AuthMapper.toDomain(res.getValue(), dto.tenantSlug));
  }

  public async refreshToken(
    dto: RefreshTokenRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const res = await this.postGateway<BackendAuthPayload>(
      CONSTANTS_API.AUTH.REFRESH,
      { refresh_token: dto.refreshToken },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    const ctx = getRequestContext();
    return Result.ok(
      AuthMapper.toDomain(
        res.getValue(),
        ctx?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG ?? "",
      ),
    );
  }

  public async logout(dto: LogoutRequestDTO): Promise<Result<void, AppError>> {
    const extraHeaders = dto.accessToken
      ? { Authorization: `Bearer ${dto.accessToken}` }
      : undefined;

    const res = await this.postGateway<unknown>(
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
    const res = await this.postGateway<{ message?: string }>(
      CONSTANTS_API.AUTH.VERIFY_EMAIL,
      { token: dto.token },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message: res.getValue().message ?? "Email berhasil diverifikasi.",
    });
  }

  public async forgotPassword(
    dto: ForgotPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const res = await this.postGateway<{ message?: string }>(
      CONSTANTS_API.AUTH.FORGOT_PASSWORD,
      { email: dto.email },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message:
        res.getValue().message ??
        "Tautan reset password telah dikirim ke email Anda.",
    });
  }

  public async resetPassword(
    dto: ResetPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const res = await this.postGateway<{ message?: string }>(
      CONSTANTS_API.AUTH.RESET_PASSWORD,
      {
        token: dto.token,
        new_password: dto.newPassword,
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok({
      message: res.getValue().message ?? "Password berhasil diperbarui.",
    });
  }
}
