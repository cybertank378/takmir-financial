import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { LogoutRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class LogoutUseCase extends BaseUseCase<LogoutRequestDTO, void> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: LogoutRequestDTO,
  ): Promise<Result<void, AppError>> {
    return this.authRepository.logout(input);
  }
}
