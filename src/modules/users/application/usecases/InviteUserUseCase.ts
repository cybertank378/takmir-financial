import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { InviteUserRequestDTO } from "@/modules/users/domain/dto/UserRequestDTO";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserMapper } from "@/modules/users/domain/mappers/UserMapper";
import { UserAuthorizationPolicy } from "@/modules/users/domain/policies/UserAuthorizationPolicy";

export interface InviteUserInput {
  context: AuthorizationContext | null | undefined;
  dto: InviteUserRequestDTO;
}

export class InviteUserUseCase extends BaseUseCase<
  InviteUserInput,
  UserMemberResponseDTO
> {
  constructor(private readonly userRepository: IUserRepository) {
    super();
  }

  public async execute(
    input: InviteUserInput,
  ): Promise<Result<UserMemberResponseDTO, AppError>> {
    const authCheck = UserAuthorizationPolicy.canManageMembers(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.userRepository.invite({
      fullName: input.dto.fullName.trim(),
      email: input.dto.email.trim().toLowerCase(),
      phone: input.dto.phone?.trim() || undefined,
      role: input.dto.role,
    });

    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    return Result.ok(UserMapper.toResponseDTO(res.getValue()));
  }
}
