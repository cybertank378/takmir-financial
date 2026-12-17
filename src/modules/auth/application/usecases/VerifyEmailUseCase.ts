import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { VerifyEmailRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthMessageResponseDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class VerifyEmailUseCase extends BaseUseCase<
  VerifyEmailRequestDTO,
  AuthMessageResponseDTO
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: VerifyEmailRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    return this.authRepository.verifyEmail({
      token: input.token.trim(),
    });
  }
}
