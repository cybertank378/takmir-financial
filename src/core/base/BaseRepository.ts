import type { AppError } from "@/core/errors/AppError";
import type { PaginatedResultDTO, PaginationQueryDTO } from "./PaginationDTO";
import type { Result } from "./Result";

export interface BaseRepository<
  TEntity,
  TId = string,
  TFilter extends PaginationQueryDTO = PaginationQueryDTO,
> {
  findById(id: TId): Promise<Result<TEntity | null, AppError>>;
  paginate?(
    filter: TFilter,
  ): Promise<Result<PaginatedResultDTO<TEntity>, AppError>>;
  save(entity: TEntity): Promise<Result<TEntity, AppError>>;
  delete?(id: TId): Promise<Result<void, AppError>>;
  restore?(id: TId): Promise<Result<TEntity, AppError>>;
}
