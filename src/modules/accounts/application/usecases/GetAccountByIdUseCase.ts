import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import type { IAccountRepository } from "@/modules/accounts/domain/interfaces/IAccountRepository";
import { AccountMapper } from "@/modules/accounts/domain/mappers/AccountMapper";
import { AccountAuthorizationPolicy } from "@/modules/accounts/domain/policies/AccountAuthorizationPolicy";

export interface GetAccountByIdInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class GetAccountByIdUseCase extends BaseUseCase<
  GetAccountByIdInput,
  AccountResponseDTO
> {
  constructor(private readonly accountRepository: IAccountRepository) {
    super();
  }

  public async execute(
    input: GetAccountByIdInput,
  ): Promise<Result<AccountResponseDTO, AppError>> {
    const authCheck = await AccountAuthorizationPolicy.canRead(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.accountRepository.getById(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const entity = res.getValue();
    if (!entity) {
      return Result.fail(
        new AppError("Akun COA tidak ditemukan", {
          code: "ERR_ACCOUNT_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    return Result.ok(AccountMapper.toResponseDTO(entity));
  }
}
