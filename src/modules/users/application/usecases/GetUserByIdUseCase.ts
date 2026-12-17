import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserMapper } from "@/modules/users/domain/mappers/UserMapper";
import { UserAuthorizationPolicy } from "@/modules/users/domain/policies/UserAuthorizationPolicy";

export interface GetUserByIdInput {
  context: AuthorizationContext | null | undefined;
  id: string;
}

export class GetUserByIdUseCase extends BaseUseCase<
  GetUserByIdInput,
  UserMemberResponseDTO
> {
  constructor(private readonly userRepository: IUserRepository) {
    super();
  }

  public async execute(
    input: GetUserByIdInput,
  ): Promise<Result<UserMemberResponseDTO, AppError>> {
    const authCheck = UserAuthorizationPolicy.canReadMembers(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const res = await this.userRepository.getById(input.id);
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const entity = res.getValue();
    if (!entity) {
      return Result.fail(
        new AppError("Data pengurus tidak ditemukan", {
          code: "ERR_USER_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    return Result.ok(UserMapper.toResponseDTO(entity));
  }
}
