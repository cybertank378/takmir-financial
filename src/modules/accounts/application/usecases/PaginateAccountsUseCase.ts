import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginateAccountsQueryDTO } from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import type { IAccountRepository } from "@/modules/accounts/domain/interfaces/IAccountRepository";
import { AccountMapper } from "@/modules/accounts/domain/mappers/AccountMapper";
import { AccountAuthorizationPolicy } from "@/modules/accounts/domain/policies/AccountAuthorizationPolicy";

export interface PaginateAccountsInput {
  context: AuthorizationContext | null | undefined;
  query: PaginateAccountsQueryDTO;
}

export class PaginateAccountsUseCase extends BaseUseCase<
  PaginateAccountsInput,
  PaginatedResultDTO<AccountResponseDTO>
> {
  constructor(private readonly accountRepository: IAccountRepository) {
    super();
  }

  public async execute(
    input: PaginateAccountsInput,
  ): Promise<Result<PaginatedResultDTO<AccountResponseDTO>, AppError>> {
    const authCheck = await AccountAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.accountRepository.paginate(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(AccountMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
