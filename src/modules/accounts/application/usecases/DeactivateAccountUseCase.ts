import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { IAccountRepository } from "@/modules/accounts/domain/interfaces/IAccountRepository";
import { AccountAuthorizationPolicy } from "@/modules/accounts/domain/policies/AccountAuthorizationPolicy";

export interface DeactivateAccountInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class DeactivateAccountUseCase extends BaseUseCase<
  DeactivateAccountInput,
  { deactivated: boolean }
> {
  constructor(private readonly accountRepository: IAccountRepository) {
    super();
  }

  public async execute(
    input: DeactivateAccountInput,
  ): Promise<Result<{ deactivated: boolean }, AppError>> {
    const authCheck = await AccountAuthorizationPolicy.canWrite(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const existingRes = await this.accountRepository.getById(input.id);
    if (existingRes.isFailure) {
      return Result.fail(existingRes.getError());
    }

    const existing = existingRes.getValue();
    if (!existing) {
      return Result.fail(
        new AppError("Akun COA tidak ditemukan", {
          code: "ERR_ACCOUNT_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    if (existing.isSystem) {
      return Result.fail(
        new DomainError("Akun bawaan sistem tidak dapat dinonaktifkan", {
          code: "ERR_SYSTEM_ACCOUNT_IMMUTABLE",
        }),
      );
    }

    const res = await this.accountRepository.deactivate(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok({ deactivated: true });
  }
}
