import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { ForgotPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthMessageResponseDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class ForgotPasswordUseCase extends BaseUseCase<
  ForgotPasswordRequestDTO,
  AuthMessageResponseDTO
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: ForgotPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    return this.authRepository.forgotPassword({
      email: input.email.trim().toLowerCase(),
    });
  }
}
