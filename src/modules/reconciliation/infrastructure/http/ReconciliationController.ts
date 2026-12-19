import { BaseController } from "@/core/base/BaseController";
import { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/ValidationError";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import type { AutoMatchBankTransactionsUseCase } from "@/modules/reconciliation/application/usecases/AutoMatchBankTransactionsUseCase";
import type { ListBankTransactionsUseCase } from "@/modules/reconciliation/application/usecases/ListBankTransactionsUseCase";
import type { MatchBankTransactionUseCase } from "@/modules/reconciliation/application/usecases/MatchBankTransactionUseCase";
import type { UploadBankStatementUseCase } from "@/modules/reconciliation/application/usecases/UploadBankStatementUseCase";
import type { BankTransactionStatus } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";
import {
  matchBankTransactionSchema,
  uploadBankStatementSchema,
} from "@/modules/reconciliation/infrastructure/validators/reconciliation.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface ReconciliationUseCases {
  readonly listTransactionsUseCase: ListBankTransactionsUseCase;
  readonly uploadStatementUseCase: UploadBankStatementUseCase;
  readonly matchTransactionUseCase: MatchBankTransactionUseCase;
  readonly autoMatchUseCase: AutoMatchBankTransactionsUseCase;
}

const MAX_CSV_BYTES = 5 * 1024 * 1024;

export class ReconciliationController extends BaseController {
  constructor(private readonly useCases: ReconciliationUseCases) {
    super();
  }

  public async listTransactions(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "GET");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const parsed = parseQueryParams(req.url);
    const result = await this.useCases.listTransactionsUseCase.execute({
      context,
      query: {
        page: parsed.page,
        limit: parsed.limit,
        search: parsed.search,
        status: parsed.filters.status as BankTransactionStatus | undefined,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Daftar mutasi bank berhasil diambil",
    });
  }

  public async uploadStatement(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "POST");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;
    const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";

    let dto: {
      fileName: string;
      csvContent: string;
      bankAccountId?: string;
    };

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const rawBankAccountId = formData.get("bankAccountId");

      if (!(file instanceof File)) {
        return HttpResultHandler.fromError(
          new ValidationError("File CSV mutasi bank wajib diunggah", [
            { field: "file", message: "File CSV wajib dipilih" },
          ]),
        );
      }

      if (file.size > MAX_CSV_BYTES) {
        return HttpResultHandler.fromError(
          new AppError("Ukuran file CSV maksimal 5MB", {
            code: "ERR_FILE_TOO_LARGE",
            statusCode: 413,
          }),
        );
      }

      const csvContent = await file.text();
      const validated = uploadBankStatementSchema.safeParse({
        fileName: file.name,
        csvContent,
        bankAccountId:
          typeof rawBankAccountId === "string" && rawBankAccountId.trim()
            ? rawBankAccountId.trim()
            : undefined,
      });

      if (!validated.success) {
        return HttpResultHandler.fromError(
          new ValidationError(
            "Validasi file mutasi bank gagal",
            validated.error.issues.map((issue) => ({
              field: issue.path.join(".") || "file",
              message: issue.message,
            })),
          ),
        );
      }

      dto = validated.data;
    } else {
      const parsed = await parseRequestBody(req, uploadBankStatementSchema);
      if (parsed.isFailure) {
        return HttpResultHandler.fromError(parsed.getError());
      }
      dto = parsed.getValue();
    }

    const result = await this.useCases.uploadStatementUseCase.execute({
      context,
      dto,
      idempotencyKey,
    });

    return HttpResultHandler.fromResult(result, {
      message: "Mutasi bank berhasil diunggah",
      status: 201,
    });
  }

  public async matchTransaction(
    req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "POST");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const parsed = await parseRequestBody(req, matchBankTransactionSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;

    const result = await this.useCases.matchTransactionUseCase.execute({
      context,
      transactionId: idParam.getValue(),
      dto: parsed.getValue(),
      idempotencyKey,
    });

    return HttpResultHandler.fromResult(result, {
      message: "Transaksi mutasi bank berhasil dicocokkan",
    });
  }

  public async autoMatch(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "POST");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;

    const result = await this.useCases.autoMatchUseCase.execute({
      context,
      idempotencyKey,
    });

    return HttpResultHandler.fromResult(result, {
      message: "Pencocokan otomatis mutasi bank selesai dijalankan",
    });
  }
}
