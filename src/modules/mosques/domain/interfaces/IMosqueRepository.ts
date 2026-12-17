import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  PaginateMosquesQueryDTO,
  UpdateMosqueProfileRequestDTO,
} from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";

export interface IMosqueRepository {
  getMyMosqueProfile(): Promise<Result<MosqueEntity, AppError>>;
  updateMyMosqueProfile(
    dto: UpdateMosqueProfileRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>>;
  getById(id: string): Promise<Result<MosqueEntity | null, AppError>>;
  updateById(
    id: string,
    dto: UpdateMosqueProfileRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>>;
  paginate(
    query: PaginateMosquesQueryDTO,
  ): Promise<Result<PaginatedResultDTO<MosqueEntity>, AppError>>;
}
