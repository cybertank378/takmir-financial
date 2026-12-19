import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { DemoLoginRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { AuthMapper } from "@/modules/auth/domain/mappers/AuthMapper";

export class DemoLoginUseCase extends BaseUseCase<
  DemoLoginRequestDTO,
  AuthSession
> {
  constructor(private readonly authRepository: IAuthRepository) {
    super();
  }

  public async execute(
    dto: DemoLoginRequestDTO,
  ): Promise<Result<AuthSession, AppError>> {
    if (!this.authRepository.demoLogin) {
      return Result.fail(
        new AppError("Layanan login demo belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    const demoResult = await this.authRepository.demoLogin(dto);
    if (demoResult.isFailure) {
      return demoResult;
    }

    const baseSession = demoResult.getValue();
    if (this.authRepository.getTenantSession && baseSession.accessToken) {
      const enriched = await this.authRepository.getTenantSession(
        baseSession.accessToken,
      );
      if (enriched.isSuccess) {
        return Result.ok(
          AuthMapper.mergeTenantSession(baseSession, enriched.getValue()),
        );
      }
    }

    return demoResult;
  }
}
