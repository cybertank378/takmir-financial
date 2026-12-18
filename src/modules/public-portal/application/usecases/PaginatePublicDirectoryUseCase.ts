import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  PaginatePublicDirectoryQueryDTO,
  PublicMosqueDirectoryDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";

export interface PaginatePublicDirectoryInput {
  query: PaginatePublicDirectoryQueryDTO;
}

export class PaginatePublicDirectoryUseCase extends BaseUseCase<
  PaginatePublicDirectoryInput,
  PaginatedResultDTO<PublicMosqueDirectoryDTO>
> {
  constructor(private readonly repository: IPublicPortalRepository) {
    super();
  }

  public async execute(
    input: PaginatePublicDirectoryInput,
  ): Promise<Result<PaginatedResultDTO<PublicMosqueDirectoryDTO>, AppError>> {
    return this.repository.paginateDirectory(input.query);
  }
}
