import { BaseController } from "@/core/base/BaseController";
import { Result } from "@/core/base/Result";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import type { DeactivateUserUseCase } from "@/modules/users/application/usecases/DeactivateUserUseCase";
import type { GetUserByIdUseCase } from "@/modules/users/application/usecases/GetUserByIdUseCase";
import type { InviteUserUseCase } from "@/modules/users/application/usecases/InviteUserUseCase";
import type { PaginateUsersUseCase } from "@/modules/users/application/usecases/PaginateUsersUseCase";
import type { UpdateUserRoleUseCase } from "@/modules/users/application/usecases/UpdateUserRoleUseCase";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";
import {
  inviteUserSchema,
  updateUserRoleSchema,
} from "@/modules/users/infrastructure/validators/user.validator";
import { getAuthContext } from "@/security/AuthContext";
import { omitFieldsForRoles } from "@/security/fieldGuard";

export interface UserUseCases {
  paginateUsersUseCase: PaginateUsersUseCase;
  getUserByIdUseCase: GetUserByIdUseCase;
  inviteUserUseCase: InviteUserUseCase;
  updateUserRoleUseCase: UpdateUserRoleUseCase;
  deactivateUserUseCase: DeactivateUserUseCase;
}

const SENSITIVE_MEMBER_FIELDS_BY_ROLE: Partial<
  Record<string, readonly (keyof UserMemberResponseDTO)[]>
> = {
  AUDITOR: ["phone"],
  STAFF: ["phone"],
};

function sanitizeMember(
  dto: UserMemberResponseDTO,
  role?: string,
): Partial<UserMemberResponseDTO> {
  return omitFieldsForRoles(
    dto as unknown as Record<string, unknown>,
    role,
    SENSITIVE_MEMBER_FIELDS_BY_ROLE as Partial<
      Record<string, readonly string[]>
    >,
  ) as Partial<UserMemberResponseDTO>;
}

export class UserController extends BaseController {
  constructor(private readonly useCases: UserUseCases) {
    super();
  }

  public async paginate(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = parseQueryParams(req.url);

    const roleFilter = parsed.filters.role as TenantMemberRole | undefined;
    const isActiveFilter =
      parsed.filters.isActive === "true"
        ? true
        : parsed.filters.isActive === "false"
          ? false
          : undefined;

    const result = await this.useCases.paginateUsersUseCase.execute({
      context,
      query: {
        page: parsed.page,
        limit: parsed.limit,
        sortBy: parsed.sortBy,
        sortOrder: parsed.sortOrder,
        search: parsed.search,
        role: roleFilter,
        isActive: isActiveFilter,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(
      paginated.items.map((item) => sanitizeMember(item, context?.role)),
      paginated.pagination,
      { message: "Daftar pengurus DKM berhasil diambil" },
    );
  }

  public async invite(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = await parseRequestBody(req, inviteUserSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.inviteUserUseCase.execute({
      context,
      dto: parsed.getValue(),
    });
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    return HttpResultHandler.fromResult(
      Result.ok(sanitizeMember(result.getValue(), context?.role)),
      { message: "Pengurus DKM berhasil diundang", status: 201 },
    );
  }

  public async getById(
    _req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const result = await this.useCases.getUserByIdUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    return HttpResultHandler.fromResult(
      Result.ok(sanitizeMember(result.getValue(), context?.role)),
      { message: "Detail pengurus DKM berhasil diambil" },
    );
  }

  public async updateRole(
    req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const parsed = await parseRequestBody(req, updateUserRoleSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.updateUserRoleUseCase.execute({
      context,
      id: idParam.getValue(),
      dto: parsed.getValue(),
    });
    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    return HttpResultHandler.fromResult(
      Result.ok(sanitizeMember(result.getValue(), context?.role)),
      { message: "Role pengurus DKM berhasil diperbarui" },
    );
  }

  public async deactivate(
    _req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const result = await this.useCases.deactivateUserUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Pengurus DKM berhasil dinonaktifkan",
    });
  }
}
