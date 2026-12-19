import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { CreateAccountRequestDTO } from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import type { IAccountRepository } from "@/modules/accounts/domain/interfaces/IAccountRepository";
import { AccountMapper } from "@/modules/accounts/domain/mappers/AccountMapper";
import { AccountAuthorizationPolicy } from "@/modules/accounts/domain/policies/AccountAuthorizationPolicy";

export interface CreateAccountInput {
  context: AuthorizationContext | null | undefined;
  dto: CreateAccountRequestDTO;
}

export class CreateAccountUseCase extends BaseUseCase<
  CreateAccountInput,
  AccountResponseDTO
> {
  constructor(private readonly accountRepository: IAccountRepository) {
    super();
  }

  public async execute(
    input: CreateAccountInput,
  ): Promise<Result<AccountResponseDTO, AppError>> {
    const authCheck = await AccountAuthorizationPolicy.canWrite(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.accountRepository.create({
      ...input.dto,
      code: input.dto.code.trim(),
      name: input.dto.name.trim(),
    });

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(AccountMapper.toResponseDTO(res.getValue()));
  }
}
