import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface RemoveCustomDomainInput {
  context: AuthorizationContext | null | undefined;
}

export class RemoveCustomDomainUseCase extends BaseUseCase<
  RemoveCustomDomainInput,
  MosqueResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: RemoveCustomDomainInput,
  ): Promise<Result<MosqueResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canManageCustomDomain(
      input.context,
    );
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = this.mosqueRepository.removeCustomDomain
      ? await this.mosqueRepository.removeCustomDomain()
      : await this.mosqueRepository.updateMyMosqueProfile({
          customDomain: null,
        });

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const dto = MosqueMapper.toResponseDTO(res.getValue());
    return Result.ok({
      ...dto,
      customDomain: null,
      customDomainStatus: "UNCONFIGURED",
      customDomainVerifyToken: null,
      customDomainVerifiedAt: null,
    });
  }
}
