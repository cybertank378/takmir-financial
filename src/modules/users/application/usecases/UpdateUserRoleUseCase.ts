import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UpdateUserRoleRequestDTO } from "@/modules/users/domain/dto/UserRequestDTO";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserMapper } from "@/modules/users/domain/mappers/UserMapper";
import { UserAuthorizationPolicy } from "@/modules/users/domain/policies/UserAuthorizationPolicy";

export interface UpdateUserRoleInput {
  context: AuthorizationContext | null | undefined;
  id: string;
  dto: UpdateUserRoleRequestDTO;
}

export class UpdateUserRoleUseCase extends BaseUseCase<
  UpdateUserRoleInput,
  UserMemberResponseDTO
> {
  constructor(private readonly userRepository: IUserRepository) {
    super();
  }

  public async execute(
    input: UpdateUserRoleInput,
  ): Promise<Result<UserMemberResponseDTO, AppError>> {
    const authCheck = UserAuthorizationPolicy.canManageMembers(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (input.context?.userId === input.id && input.dto.role !== "OWNER") {
      return Result.fail(
        new DomainError(
          "Ketua DKM tidak dapat menurunkan role dirinya sendiri",
          { code: "ERR_CANNOT_DEMOTE_SELF" },
        ),
      );
    }

    const res = await this.userRepository.updateRole(input.id, input.dto);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(UserMapper.toResponseDTO(res.getValue()));
  }
}
