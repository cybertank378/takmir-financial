import { BaseUseCase } from "@/core/base/BaseUseCase";
import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { PaginateUsersQueryDTO } from "@/modules/users/domain/dto/UserRequestDTO";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserMapper } from "@/modules/users/domain/mappers/UserMapper";
import { UserAuthorizationPolicy } from "@/modules/users/domain/policies/UserAuthorizationPolicy";

export interface PaginateUsersInput {
  context: AuthorizationContext | null | undefined;
  query: PaginateUsersQueryDTO;
}

export class PaginateUsersUseCase extends BaseUseCase<
  PaginateUsersInput,
  PaginatedResultDTO<UserMemberResponseDTO>
> {
  constructor(private readonly userRepository: IUserRepository) {
    super();
  }

  public async execute(
    input: PaginateUsersInput,
  ): Promise<Result<PaginatedResultDTO<UserMemberResponseDTO>, AppError>> {
    const authCheck = UserAuthorizationPolicy.canReadMembers(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.userRepository.paginate(input.query);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const paginated = res.getValue();
    return Result.ok({
      items: paginated.items.map(UserMapper.toResponseDTO),
      pagination: paginated.pagination,
    });
  }
}
