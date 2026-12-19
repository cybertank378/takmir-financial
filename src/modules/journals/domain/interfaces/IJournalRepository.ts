import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  CloseFiscalPeriodRequestDTO,
  CreateJournalRepositoryPayload,
  PaginateJournalsQueryDTO,
} from "@/modules/journals/domain/dto/JournalRequestDTO";
import type {
  CloseFiscalPeriodResponseDTO,
  FiscalPeriodDTO,
} from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";

export interface IJournalRepository {
  paginate(
    query: PaginateJournalsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<JournalEntryEntity>, AppError>>;
  getById(id: string): Promise<Result<JournalEntryEntity | null, AppError>>;
  create(
    payload: CreateJournalRepositoryPayload,
    idempotencyKey?: string,
  ): Promise<Result<JournalEntryEntity, AppError>>;
  approve(id: string): Promise<Result<JournalEntryEntity, AppError>>;
  submitDraft?(
    id: string,
    idempotencyKey?: string,
  ): Promise<Result<JournalEntryEntity, AppError>>;
  reject?(
    id: string,
    reason: string,
  ): Promise<Result<JournalEntryEntity, AppError>>;
  reverse(
    id: string,
    reason: string,
    idempotencyKey?: string,
  ): Promise<Result<JournalEntryEntity, AppError>>;
  closeFiscalPeriod(
    dto: CloseFiscalPeriodRequestDTO,
  ): Promise<Result<CloseFiscalPeriodResponseDTO, AppError>>;
  listFiscalPeriods?(): Promise<Result<FiscalPeriodDTO[], AppError>>;
}
