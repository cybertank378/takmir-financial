import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { SyncMosquesResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface SyncMosquesInput {
  context: AuthorizationContext | null | undefined;
}

export class SyncMosquesUseCase extends BaseUseCase<
  SyncMosquesInput,
  SyncMosquesResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: SyncMosquesInput,
  ): Promise<Result<SyncMosquesResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canPaginateAll(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (!this.mosqueRepository.syncMosques) {
      return Result.fail(
        new ApiError("Sinkronisasi data masjid tidak tersedia", {
          code: "ERR_MOSQUE_SYNC_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    return this.mosqueRepository.syncMosques();
  }
}
