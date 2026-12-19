import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface VerifyCustomDomainInput {
  context: AuthorizationContext | null | undefined;
}

export class VerifyCustomDomainUseCase extends BaseUseCase<
  VerifyCustomDomainInput,
  MosqueResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: VerifyCustomDomainInput,
  ): Promise<Result<MosqueResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canManageCustomDomain(
      input.context,
    );
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (!this.mosqueRepository.verifyCustomDomain) {
      return Result.fail(
        new ApiError(
          "Verifikasi custom domain tidak tersedia pada repository",
          {
            code: "ERR_CUSTOM_DOMAIN_VERIFY_UNAVAILABLE",
            statusCode: 501,
          },
        ),
      );
    }

    const res = await this.mosqueRepository.verifyCustomDomain();
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(MosqueMapper.toResponseDTO(res.getValue()));
  }
}
