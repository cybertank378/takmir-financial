import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserAuthorizationPolicy } from "@/modules/users/domain/policies/UserAuthorizationPolicy";

export interface DeactivateUserInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class DeactivateUserUseCase extends BaseUseCase<
  DeactivateUserInput,
  { deactivated: boolean }
> {
  constructor(private readonly userRepository: IUserRepository) {
    super();
  }

  public async execute(
    input: DeactivateUserInput,
  ): Promise<Result<{ deactivated: boolean }, AppError>> {
    const authCheck = UserAuthorizationPolicy.canManageMembers(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (input.context?.userId === input.id) {
      return Result.fail(
        new DomainError("Anda tidak dapat menonaktifkan akun Anda sendiri", {
          code: "ERR_CANNOT_DEACTIVATE_SELF",
        }),
      );
    }

    const res = await this.userRepository.deactivate(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok({ deactivated: true });
  }
}
