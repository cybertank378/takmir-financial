import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  CreateAccountRequestDTO,
  PaginateAccountsQueryDTO,
} from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type { AccountEntity } from "@/modules/accounts/domain/entities/AccountEntity";

export interface IAccountRepository {
  paginate(
    query: PaginateAccountsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<AccountEntity>, AppError>>;
  getById(id: string): Promise<Result<AccountEntity | null, AppError>>;
  create(
    dto: CreateAccountRequestDTO,
  ): Promise<Result<AccountEntity, AppError>>;
  deactivate(id: string): Promise<Result<void, AppError>>;
}
