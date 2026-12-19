import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  InviteUserRequestDTO,
  PaginateUsersQueryDTO,
  UpdateUserRoleRequestDTO,
} from "@/modules/users/domain/dto/UserRequestDTO";
import type { UserMemberEntity } from "@/modules/users/domain/entities/UserMemberEntity";

export interface IUserRepository {
  paginate(
    query: PaginateUsersQueryDTO,
  ): Promise<Result<PaginatedResultDTO<UserMemberEntity>, AppError>>;
  getById(id: string): Promise<Result<UserMemberEntity | null, AppError>>;
  invite(
    dto: InviteUserRequestDTO,
  ): Promise<Result<UserMemberEntity, AppError>>;
  updateRole(
    id: string,
    dto: UpdateUserRoleRequestDTO,
  ): Promise<Result<UserMemberEntity, AppError>>;
  deactivate(id: string): Promise<Result<void, AppError>>;
}
