import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UpdateMosqueStatusRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface UpdateMosqueStatusInput {
  context: AuthorizationContext | null | undefined;
  mosqueId: string;
  dto: UpdateMosqueStatusRequestDTO;
}

export class UpdateMosqueStatusUseCase extends BaseUseCase<
  UpdateMosqueStatusInput,
  MosqueResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: UpdateMosqueStatusInput,
  ): Promise<Result<MosqueResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canPaginateAll(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (!this.mosqueRepository.updateStatus) {
      return Result.fail(
        new ApiError("Aksi ubah status masjid tidak tersedia", {
          code: "ERR_MOSQUE_STATUS_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const res = await this.mosqueRepository.updateStatus(
      input.mosqueId,
      input.dto,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(MosqueMapper.toResponseDTO(res.getValue()));
  }
}
