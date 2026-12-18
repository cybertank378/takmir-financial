import { BaseController } from "@/core/base/BaseController";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import type { GetFundByIdUseCase } from "@/modules/funds/application/usecases/GetFundByIdUseCase";
import type { GetFundSummaryUseCase } from "@/modules/funds/application/usecases/GetFundSummaryUseCase";
import type { PaginateFundsUseCase } from "@/modules/funds/application/usecases/PaginateFundsUseCase";
import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface FundUseCases {
  paginateFundsUseCase: PaginateFundsUseCase;
  getFundSummaryUseCase: GetFundSummaryUseCase;
  getFundByIdUseCase: GetFundByIdUseCase;
}

export class FundController extends BaseController {
  constructor(private readonly useCases: FundUseCases) {
    super();
  }

  public async paginate(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = parseQueryParams(req.url);

    const restrictionType = parsed.filters.restrictionType as
      | FundRestrictionType
      | undefined;
    const isActive =
      parsed.filters.isActive === "true"
        ? true
        : parsed.filters.isActive === "false"
          ? false
          : undefined;

    const result = await this.useCases.paginateFundsUseCase.execute({
      context,
      query: {
        page: parsed.page,
        limit: parsed.limit,
        sortBy: parsed.sortBy,
        sortOrder: parsed.sortOrder,
        search: parsed.search,
        restrictionType,
        isActive,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Daftar dana masjid berhasil diambil",
    });
  }

  public async getSummary(): Promise<Response> {
    const context = await getAuthContext();
    const result = await this.useCases.getFundSummaryUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Ringkasan saldo dana berhasil diambil",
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

    const result = await this.useCases.getFundByIdUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Detail dana masjid berhasil diambil",
    });
  }
}
