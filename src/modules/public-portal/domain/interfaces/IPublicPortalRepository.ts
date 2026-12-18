import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  PaginatePublicDirectoryQueryDTO,
  PublicDashboardDTO,
  PublicMosqueDirectoryDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";

export interface IPublicPortalRepository {
  getPublicDashboard(
    slug: string,
  ): Promise<Result<PublicDashboardDTO, AppError>>;
  paginateDirectory(
    query: PaginatePublicDirectoryQueryDTO,
  ): Promise<Result<PaginatedResultDTO<PublicMosqueDirectoryDTO>, AppError>>;
}
