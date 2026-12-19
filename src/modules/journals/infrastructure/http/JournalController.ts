import { BaseController } from "@/core/base/BaseController";
import { AppError } from "@/core/errors/AppError";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import type { ApproveJournalUseCase } from "@/modules/journals/application/usecases/ApproveJournalUseCase";
import type { CloseFiscalPeriodUseCase } from "@/modules/journals/application/usecases/CloseFiscalPeriodUseCase";
import type { CreateJournalUseCase } from "@/modules/journals/application/usecases/CreateJournalUseCase";
import type { GetJournalByIdUseCase } from "@/modules/journals/application/usecases/GetJournalByIdUseCase";
import type { ListFiscalPeriodsUseCase } from "@/modules/journals/application/usecases/ListFiscalPeriodsUseCase";
import type { PaginateJournalsUseCase } from "@/modules/journals/application/usecases/PaginateJournalsUseCase";
import type { RejectJournalUseCase } from "@/modules/journals/application/usecases/RejectJournalUseCase";
import type { ReverseJournalUseCase } from "@/modules/journals/application/usecases/ReverseJournalUseCase";
import type { SubmitDraftJournalUseCase } from "@/modules/journals/application/usecases/SubmitDraftJournalUseCase";
import type { JournalEntryStatus } from "@/modules/journals/domain/entities/JournalEntryEntity";
import {
  closeFiscalPeriodSchema,
  createJournalSchema,
  rejectJournalSchema,
  reverseJournalSchema,
} from "@/modules/journals/infrastructure/validators/journal.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface JournalUseCases {
  paginateJournalsUseCase: PaginateJournalsUseCase;
  getJournalByIdUseCase: GetJournalByIdUseCase;
  createJournalUseCase: CreateJournalUseCase;
  approveJournalUseCase: ApproveJournalUseCase;
  submitDraftJournalUseCase?: SubmitDraftJournalUseCase;
  rejectJournalUseCase?: RejectJournalUseCase;
  reverseJournalUseCase: ReverseJournalUseCase;
  closeFiscalPeriodUseCase: CloseFiscalPeriodUseCase;
  listFiscalPeriodsUseCase?: ListFiscalPeriodsUseCase;
}

export class JournalController extends BaseController {
  constructor(private readonly useCases: JournalUseCases) {
    super();
  }

  public async paginate(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = parseQueryParams(req.url);

    const result = await this.useCases.paginateJournalsUseCase.execute({
      context,
      query: {
        page: parsed.page,
        limit: parsed.limit,
        sortBy: parsed.sortBy,
        sortOrder: parsed.sortOrder,
        search: parsed.search,
        status: parsed.filters.status as JournalEntryStatus | undefined,
        fundId: parsed.filters.fundId,
        startDate: parsed.filters.startDate,
        endDate: parsed.filters.endDate,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Daftar jurnal berhasil diambil",
    });
  }

  public async getById(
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

    const result = await this.useCases.getJournalByIdUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Detail jurnal berhasil diambil",
    });
  }

  public async create(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = await parseRequestBody(req, createJournalSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;

    const result = await this.useCases.createJournalUseCase.execute({
      context,
      dto: parsed.getValue(),
      idempotencyKey,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Transaksi jurnal berhasil dicatat",
      status: 201,
    });
  }

  public async approve(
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

    const result = await this.useCases.approveJournalUseCase.execute({
      context,
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Jurnal berhasil disetujui dan diposting",
    });
  }

  public async reverse(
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

    const parsed = await parseRequestBody(req, reverseJournalSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;

    const result = await this.useCases.reverseJournalUseCase.execute({
      context,
      id: idParam.getValue(),
      reason: parsed.getValue().reason,
      idempotencyKey,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Jurnal pembalik (reversal) berhasil dibuat",
      status: 201,
    });
  }

  public async closeFiscalPeriod(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    const parsed = await parseRequestBody(req, closeFiscalPeriodSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.closeFiscalPeriodUseCase.execute({
      context,
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Periode buku berhasil ditutup",
    });
  }

  public async submitDraft(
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
    if (!this.useCases.submitDraftJournalUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan submit draft belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;
    const result = await this.useCases.submitDraftJournalUseCase.execute({
      context,
      id: idParam.getValue(),
      idempotencyKey,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Draft jurnal berhasil diajukan/diposting",
    });
  }

  public async reject(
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
    const parsed = await parseRequestBody(req, rejectJournalSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }
    if (!this.useCases.rejectJournalUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan penolakan jurnal belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const result = await this.useCases.rejectJournalUseCase.execute({
      context,
      id: idParam.getValue(),
      reason: parsed.getValue().reason,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Pengajuan jurnal pengeluaran berhasil ditolak",
    });
  }

  public async listFiscalPeriods(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const guard = assertTenantAutonomousAccess(context, req.method);
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }
    if (!this.useCases.listFiscalPeriodsUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan riwayat tutup buku belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    const result = await this.useCases.listFiscalPeriodsUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Riwayat periode tutup buku berhasil diambil",
    });
  }
}
