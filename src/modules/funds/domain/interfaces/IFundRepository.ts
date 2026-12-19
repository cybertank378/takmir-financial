import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  CreateFundRequestDTO,
  PaginateFundsQueryDTO,
  UpdateFundRequestDTO,
} from "@/modules/funds/domain/dto/FundRequestDTO";
import type { FundSummaryDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { FundEntity } from "@/modules/funds/domain/entities/FundEntity";

export interface IFundRepository {
  paginate(
    query: PaginateFundsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<FundEntity>, AppError>>;
  getById(id: string): Promise<Result<FundEntity | null, AppError>>;
  getSummary(): Promise<Result<FundSummaryDTO, AppError>>;
  create?(
    dto: CreateFundRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<FundEntity, AppError>>;
  update?(
    id: string,
    dto: UpdateFundRequestDTO,
  ): Promise<Result<FundEntity, AppError>>;
}
