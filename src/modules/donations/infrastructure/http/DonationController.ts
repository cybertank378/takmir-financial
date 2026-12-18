import { BaseController } from "@/core/base/BaseController";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import type { CreateCampaignUseCase } from "@/modules/donations/application/usecases/CreateCampaignUseCase";
import type { CreateDonationCheckoutUseCase } from "@/modules/donations/application/usecases/CreateDonationCheckoutUseCase";
import type { GetDonationStatusUseCase } from "@/modules/donations/application/usecases/GetDonationStatusUseCase";
import type { PaginateCampaignsUseCase } from "@/modules/donations/application/usecases/PaginateCampaignsUseCase";
import type { PaginateDonationsUseCase } from "@/modules/donations/application/usecases/PaginateDonationsUseCase";
import type { UpdateCampaignStatusUseCase } from "@/modules/donations/application/usecases/UpdateCampaignStatusUseCase";
import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import type {
  DonationPaymentMethod,
  DonationStatus,
} from "@/modules/donations/domain/entities/DonationEntity";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";
import {
  createCampaignSchema,
  createDonationCheckoutSchema,
  updateCampaignStatusSchema,
} from "@/modules/donations/infrastructure/validators/donation.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export interface DonationUseCases {
  paginateCampaignsUseCase: PaginateCampaignsUseCase;
  createCampaignUseCase: CreateCampaignUseCase;
  updateCampaignStatusUseCase: UpdateCampaignStatusUseCase;
  paginateDonationsUseCase: PaginateDonationsUseCase;
  createDonationCheckoutUseCase: CreateDonationCheckoutUseCase;
  getDonationStatusUseCase: GetDonationStatusUseCase;
  donationRepository: IDonationRepository;
}

export class DonationController extends BaseController {
  constructor(private readonly useCases: DonationUseCases) {
    super();
  }

  public async paginateCampaigns(req: Request): Promise<Response> {
    const parsed = parseQueryParams(req.url);
    const result = await this.useCases.paginateCampaignsUseCase.execute({
      query: {
        page: parsed.page,
        limit: parsed.limit,
        sortBy: parsed.sortBy,
        sortOrder: parsed.sortOrder,
        search: parsed.search,
        status: parsed.filters.status as CampaignStatus | undefined,
        fundId: parsed.filters.fundId,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Daftar kampanye donasi berhasil diambil",
    });
  }

  public async getCampaignById(
    _req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const res = await this.useCases.donationRepository.getCampaignById(
      idParam.getValue(),
    );
    if (res.isFailure) {
      return HttpResultHandler.fromError(res.getError());
    }

    const entity = res.getValue();
    if (!entity) {
      return HttpResultHandler.fromError(
        new AppError("Kampanye donasi tidak ditemukan", {
          code: "ERR_CAMPAIGN_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }

    return HttpResultHandler.fromResult(
      Result.ok(CampaignMapper.toResponseDTO(entity)),
      { message: "Detail kampanye donasi berhasil diambil" },
    );
  }

  public async createCampaign(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "POST");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const parsed = await parseRequestBody(req, createCampaignSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;

    const result = await this.useCases.createCampaignUseCase.execute({
      context,
      dto: parsed.getValue(),
      idempotencyKey,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Kampanye donasi berhasil dibuat",
      status: 201,
    });
  }

  public async updateCampaignStatus(
    req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "PATCH");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const parsed = await parseRequestBody(req, updateCampaignStatusSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.updateCampaignStatusUseCase.execute({
      context,
      id: idParam.getValue(),
      status: parsed.getValue().status,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Status kampanye donasi berhasil diperbarui",
    });
  }

  public async paginateDonations(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const access = assertTenantAutonomousAccess(context, "GET");
    if (access.isFailure) {
      return HttpResultHandler.fromError(access.getError());
    }

    const parsed = parseQueryParams(req.url);

    const result = await this.useCases.paginateDonationsUseCase.execute({
      context,
      query: {
        page: parsed.page,
        limit: parsed.limit,
        sortBy: parsed.sortBy,
        sortOrder: parsed.sortOrder,
        search: parsed.search,
        campaignId: parsed.filters.campaignId,
        status: parsed.filters.status as DonationStatus | undefined,
        paymentMethod: parsed.filters.paymentMethod as
          | DonationPaymentMethod
          | undefined,
      },
    });

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError());
    }

    const paginated = result.getValue();
    return HttpResultHandler.paginated(paginated.items, paginated.pagination, {
      message: "Daftar transaksi donasi berhasil diambil",
    });
  }

  public async createDonationCheckout(req: Request): Promise<Response> {
    const parsed = await parseRequestBody(req, createDonationCheckoutSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const idempotencyKey =
      req.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || undefined;

    const result = await this.useCases.createDonationCheckoutUseCase.execute({
      dto: parsed.getValue(),
      idempotencyKey,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Invoice pembayaran donasi berhasil dibuat",
      status: 201,
    });
  }

  public async getDonationStatus(
    _req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const result = await this.useCases.getDonationStatusUseCase.execute({
      id: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Status transaksi donasi berhasil diambil",
    });
  }
}
