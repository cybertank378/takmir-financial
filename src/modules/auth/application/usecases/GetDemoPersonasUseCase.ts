import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { DemoPersonaDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class GetDemoPersonasUseCase extends BaseUseCase<
  void,
  DemoPersonaDTO[]
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(): Promise<Result<DemoPersonaDTO[], AppError>> {
    if (!this.authRepository.getDemoPersonas) {
      return Result.fail(
        new AppError("Layanan daftar persona demo belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    return this.authRepository.getDemoPersonas();
  }
}
