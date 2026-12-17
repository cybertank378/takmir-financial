import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UpdateMosqueProfileRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface UpdateMosqueProfileInput {
  context: AuthorizationContext | null | undefined;
  mosqueId?: string;
  dto: UpdateMosqueProfileRequestDTO;
}

export class UpdateMosqueProfileUseCase extends BaseUseCase<
  UpdateMosqueProfileInput,
  MosqueResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: UpdateMosqueProfileInput,
  ): Promise<Result<MosqueResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canUpdateProfile(
      input.context,
      input.dto,
      input.mosqueId,
    );
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = input.mosqueId
      ? await this.mosqueRepository.updateById(input.mosqueId, input.dto)
      : await this.mosqueRepository.updateMyMosqueProfile(input.dto);

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(MosqueMapper.toResponseDTO(res.getValue()));
  }
}
