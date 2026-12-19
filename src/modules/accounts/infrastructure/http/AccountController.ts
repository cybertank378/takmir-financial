import { BaseController } from "@/core/base/BaseController";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import type { CreateAccountUseCase } from "@/modules/accounts/application/usecases/CreateAccountUseCase";
import type { DeactivateAccountUseCase } from "@/modules/accounts/application/usecases/DeactivateAccountUseCase";
import type { GetAccountByIdUseCase } from "@/modules/accounts/application/usecases/GetAccountByIdUseCase";
import type { PaginateAccountsUseCase } from "@/modules/accounts/application/usecases/PaginateAccountsUseCase";
import type { AccountType } from "@/modules/accounts/domain/entities/AccountEntity";
import { createAccountSchema } from "@/modules/accounts/infrastructure/validators/account.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface AccountUseCases {
  paginateAccountsUseCase: PaginateAccountsUseCase;
  getAccountByIdUseCase: GetAccountByIdUseCase;
  createAccountUseCase: CreateAccountUseCase;
  deactivateAccountUseCase: DeactivateAccountUseCase;
}

export class AccountController extends BaseController {
  constructor(private readonly useCases: AccountUseCases) {
    super();
  }

  public async paginate(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = parseQueryParams(req.url);

    const fundId = parsed.filters.fundId;
    const accountType = parsed.filters.accountType as AccountType | undefined;
    const isActive =
      parsed.filters.isActive === "true"
        ? true
        : parsed.filters.isActive === "false"
          ? false
          : undefined;

    const result = await this.useCases.paginateAccountsUseCase.execute({
      context,
      query: {
        page: parsed.page,
        limit: parsed.limit,
        sortBy: parsed.sortBy,
        sortOrder: parsed.sortOrder,
        search: parsed.search,
        fundId,
        accountType,
        isActive,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Daftar akun COA berhasil diambil",
    });
  }

  public async create(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = await parseRequestBody(req, createAccountSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.createAccountUseCase.execute({
      context,
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Akun COA berhasil dibuat",
      status: 201,
    });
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

    const result = await this.useCases.getAccountByIdUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Detail akun COA berhasil diambil",
    });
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

    const result = await this.useCases.deactivateAccountUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Akun COA berhasil dinonaktifkan",
    });
  }
}
