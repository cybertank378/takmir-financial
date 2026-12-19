import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { LoginRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class LoginUseCase extends BaseUseCase<LoginRequestDTO, AuthSession> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    input: LoginRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    const identifier = (input.identifier ?? input.email ?? "")
      .trim()
      .toLowerCase();
    return this.authRepository.login({
      identifier,
      email: identifier,
      password: input.password,
    });
  }
}
