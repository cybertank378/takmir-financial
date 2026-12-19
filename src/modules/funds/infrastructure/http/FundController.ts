import { BaseController } from "@/core/base/BaseController";
import { AppError } from "@/core/errors/AppError";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import type { CreateFundUseCase } from "@/modules/funds/application/usecases/CreateFundUseCase";
import type { GetFundByIdUseCase } from "@/modules/funds/application/usecases/GetFundByIdUseCase";
import type { GetFundSummaryUseCase } from "@/modules/funds/application/usecases/GetFundSummaryUseCase";
import type { PaginateFundsUseCase } from "@/modules/funds/application/usecases/PaginateFundsUseCase";
import type { UpdateFundUseCase } from "@/modules/funds/application/usecases/UpdateFundUseCase";
import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";
import {
  createFundSchema,
  updateFundSchema,
} from "@/modules/funds/infrastructure/validators/fund.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface FundUseCases {
  paginateFundsUseCase: PaginateFundsUseCase;
  getFundSummaryUseCase: GetFundSummaryUseCase;
  getFundByIdUseCase: GetFundByIdUseCase;
  createFundUseCase?: CreateFundUseCase;
  updateFundUseCase?: UpdateFundUseCase;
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

  public async create(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = await parseRequestBody(req, createFundSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }
    if (!this.useCases.createFundUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan tambah pos dana belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;
    const result = await this.useCases.createFundUseCase.execute({
      context,
      dto: parsed.getValue(),
      idempotencyKey,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Pos dana ISAK 35 berhasil dibuat",
      status: 201,
    });
  }

  public async update(
    req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }
    const parsed = await parseRequestBody(req, updateFundSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }
    if (!this.useCases.updateFundUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan ubah pos dana belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const result = await this.useCases.updateFundUseCase.execute({
      context,
      id: idParam.getValue(),
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Pos dana ISAK 35 berhasil diperbarui",
    });
  }
}
