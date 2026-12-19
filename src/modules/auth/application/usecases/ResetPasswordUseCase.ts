import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { ResetPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthMessageResponseDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class ResetPasswordUseCase extends BaseUseCase<
  ResetPasswordRequestDTO,
  AuthMessageResponseDTO
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: ResetPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    const otp = (input.otp ?? input.token ?? "").trim();
    return this.authRepository.resetPassword({
      ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
      otp,
      ...(input.token ? { token: input.token.trim() } : {}),
      newPassword: input.newPassword,
      ...(input.confirmPassword
        ? { confirmPassword: input.confirmPassword }
        : {}),
    });
  }
}
