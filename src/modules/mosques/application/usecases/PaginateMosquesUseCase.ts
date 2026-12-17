import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginateMosquesQueryDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface PaginateMosquesInput {
  context: AuthorizationContext | null | undefined;
  query: PaginateMosquesQueryDTO;
}

export class PaginateMosquesUseCase extends BaseUseCase<
  PaginateMosquesInput,
  PaginatedResultDTO<MosqueResponseDTO>
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: PaginateMosquesInput,
  ): Promise<Result<PaginatedResultDTO<MosqueResponseDTO>, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canPaginateAll(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.mosqueRepository.paginate(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(MosqueMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
