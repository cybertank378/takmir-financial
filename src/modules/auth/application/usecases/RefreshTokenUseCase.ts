import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { RefreshTokenRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class RefreshTokenUseCase extends BaseUseCase<
  RefreshTokenRequestDTO,
  AuthSession
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: RefreshTokenRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    if (!input.refreshToken || input.refreshToken.trim().length === 0) {
      return this.fail(
        new AppError("Refresh token tidak ditemukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    return this.authRepository.refreshToken(input);
  }
}
