import { BaseController } from "@/core/base/BaseController";
import { AppError } from "@/core/errors/AppError";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import type { GetAdoptionStatsUseCase } from "@/modules/mosques/application/usecases/GetAdoptionStatsUseCase";
import type { GetMosqueProfileUseCase } from "@/modules/mosques/application/usecases/GetMosqueProfileUseCase";
import type { ListSubscriptionUpgradesUseCase } from "@/modules/mosques/application/usecases/ListSubscriptionUpgradesUseCase";
import type { PaginateMosquesUseCase } from "@/modules/mosques/application/usecases/PaginateMosquesUseCase";
import type { RemoveCustomDomainUseCase } from "@/modules/mosques/application/usecases/RemoveCustomDomainUseCase";
import type { RequestSubscriptionUpgradeUseCase } from "@/modules/mosques/application/usecases/RequestSubscriptionUpgradeUseCase";
import type { ReviewSubscriptionUpgradeUseCase } from "@/modules/mosques/application/usecases/ReviewSubscriptionUpgradeUseCase";
import type { SetCustomDomainUseCase } from "@/modules/mosques/application/usecases/SetCustomDomainUseCase";
import type { SyncMosquesUseCase } from "@/modules/mosques/application/usecases/SyncMosquesUseCase";
import type { UpdateMosqueProfileUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueProfileUseCase";
import type { UpdateMosqueStatusUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueStatusUseCase";
import type { UpdateTenantSubscriptionUseCase } from "@/modules/mosques/application/usecases/UpdateTenantSubscriptionUseCase";
import type { VerifyCustomDomainUseCase } from "@/modules/mosques/application/usecases/VerifyCustomDomainUseCase";
import {
  requestSubscriptionUpgradeSchema,
  reviewSubscriptionUpgradeSchema,
  setCustomDomainSchema,
  updateMosqueProfileSchema,
  updateMosqueStatusSchema,
  updateTenantSubscriptionSchema,
} from "@/modules/mosques/infrastructure/validators/mosque.validator";
import { getAuthContext } from "@/security/AuthContext";
import { assertPlatformAccess } from "@/security/scopeGuard";

export interface MosqueUseCases {
  getMosqueProfileUseCase: GetMosqueProfileUseCase;
  updateMosqueProfileUseCase: UpdateMosqueProfileUseCase;
  paginateMosquesUseCase: PaginateMosquesUseCase;
  updateMosqueStatusUseCase?: UpdateMosqueStatusUseCase;
  syncMosquesUseCase?: SyncMosquesUseCase;
  setCustomDomainUseCase?: SetCustomDomainUseCase;
  verifyCustomDomainUseCase?: VerifyCustomDomainUseCase;
  removeCustomDomainUseCase?: RemoveCustomDomainUseCase;
  getAdoptionStatsUseCase?: GetAdoptionStatsUseCase;
  requestSubscriptionUpgradeUseCase?: RequestSubscriptionUpgradeUseCase;
  listSubscriptionUpgradesUseCase?: ListSubscriptionUpgradesUseCase;
  reviewSubscriptionUpgradeUseCase?: ReviewSubscriptionUpgradeUseCase;
  updateTenantSubscriptionUseCase?: UpdateTenantSubscriptionUseCase;
}

export class MosqueController extends BaseController {
  constructor(private readonly useCases: MosqueUseCases) {
    super();
  }

  public async getProfileOrList(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const { searchParams } = new URL(req.url);

    if (searchParams.get("scope") === "all") {
      const parsed = parseQueryParams(req.url);
      const result = await this.useCases.paginateMosquesUseCase.execute({
        context,
        query: {
          page: parsed.page,
          limit: parsed.limit,
          sortBy: parsed.sortBy,
          sortOrder: parsed.sortOrder,
          search: parsed.search,
          status: parsed.filters.status,
        },
      });

      if (result.isFailure) {
        return HttpResultHandler.fromError(result.getError());
      }

      const paginated = result.getValue();
      return HttpResultHandler.paginated(
        paginated.items,
        paginated.pagination,
        { message: "Daftar masjid berhasil diambil" },
      );
    }

    const result = await this.useCases.getMosqueProfileUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Profil masjid berhasil diambil",
    });
  }

  public async updateMyProfile(req: Request): Promise<Response> {
    const context = await getAuthContext();
    const parsed = await parseRequestBody(req, updateMosqueProfileSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.updateMosqueProfileUseCase.execute({
      context,
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Profil masjid berhasil diperbarui",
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

    const result = await this.useCases.getMosqueProfileUseCase.execute({
      context,
      mosqueId: idParam.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Detail masjid berhasil diambil",
    });
  }

  public async updateById(
    req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    const context = await getAuthContext();
    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const parsed = await parseRequestBody(req, updateMosqueProfileSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.updateMosqueProfileUseCase.execute({
      context,
      mosqueId: idParam.getValue(),
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Data masjid berhasil diperbarui",
    });
  }

  public async setCustomDomain(req: Request): Promise<Response> {
    if (!this.useCases.setCustomDomainUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Fitur custom domain tidak aktif", {
          code: "ERR_CUSTOM_DOMAIN_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const parsed = await parseRequestBody(req, setCustomDomainSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.setCustomDomainUseCase.execute({
      context,
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message:
        "Custom domain tersimpan. Silakan tambahkan record DNS CNAME & TXT untuk verifikasi.",
    });
  }

  public async verifyCustomDomain(_req: Request): Promise<Response> {
    if (!this.useCases.verifyCustomDomainUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Fitur verifikasi custom domain tidak aktif", {
          code: "ERR_CUSTOM_DOMAIN_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const result = await this.useCases.verifyCustomDomainUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Verifikasi DNS custom domain berhasil",
    });
  }

  public async removeCustomDomain(_req: Request): Promise<Response> {
    if (!this.useCases.removeCustomDomainUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Fitur hapus custom domain tidak aktif", {
          code: "ERR_CUSTOM_DOMAIN_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const result = await this.useCases.removeCustomDomainUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Custom domain berhasil dihapus",
    });
  }

  public async updateStatusById(
    req: Request,
    params: Record<string, string | string[] | undefined>,
  ): Promise<Response> {
    if (!this.useCases.updateMosqueStatusUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Aksi ubah status masjid tidak aktif", {
          code: "ERR_MOSQUE_STATUS_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const platformGuard = assertPlatformAccess(context, [
      "SUPER_ADMIN",
      "ADMIN_LTMNU",
    ]);
    if (platformGuard.isFailure) {
      return HttpResultHandler.fromError(platformGuard.getError());
    }

    const idParam = RouteParamHelper.getUuidParam(params, "id");
    if (idParam.isFailure) {
      return HttpResultHandler.fromError(idParam.getError());
    }

    const parsed = await parseRequestBody(req, updateMosqueStatusSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.updateMosqueStatusUseCase.execute({
      context,
      mosqueId: idParam.getValue(),
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Status masjid berhasil diperbarui",
    });
  }

  public async syncMosques(_req: Request): Promise<Response> {
    if (!this.useCases.syncMosquesUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Sinkronisasi data masjid tidak aktif", {
          code: "ERR_MOSQUE_SYNC_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const platformGuard = assertPlatformAccess(context, [
      "SUPER_ADMIN",
      "ADMIN_LTMNU",
    ]);
    if (platformGuard.isFailure) {
      return HttpResultHandler.fromError(platformGuard.getError());
    }

    const result = await this.useCases.syncMosquesUseCase.execute({ context });
    return HttpResultHandler.fromResult(result, {
      message: "Sinkronisasi data masjid berhasil",
    });
  }

  public async getAdoptionStats(_req: Request): Promise<Response> {
    if (!this.useCases.getAdoptionStatsUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan statistik adopsi wilayah belum dikonfigurasi", {
          code: "ERR_ADOPTION_STATS_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const platformGuard = assertPlatformAccess(context, [
      "SUPER_ADMIN",
      "ADMIN_LTMNU",
    ]);
    if (platformGuard.isFailure) {
      return HttpResultHandler.fromError(platformGuard.getError());
    }

    const result = await this.useCases.getAdoptionStatsUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Statistik adopsi wilayah berhasil diambil",
    });
  }

  public async requestSubscriptionUpgrade(req: Request): Promise<Response> {
    if (!this.useCases.requestSubscriptionUpgradeUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan pengajuan upgrade belum dikonfigurasi", {
          code: "ERR_SUBSCRIPTION_UPGRADE_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const parsed = await parseRequestBody(
      req,
      requestSubscriptionUpgradeSchema,
    );
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result =
      await this.useCases.requestSubscriptionUpgradeUseCase.execute({
        context,
        dto: parsed.getValue(),
      });
    return HttpResultHandler.fromResult(result, {
      message: "Pengajuan upgrade paket langganan berhasil dikirim",
      status: 201,
    });
  }

  public async listSubscriptionUpgrades(_req: Request): Promise<Response> {
    if (!this.useCases.listSubscriptionUpgradesUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan daftar upgrade langganan belum dikonfigurasi", {
          code: "ERR_SUBSCRIPTION_UPGRADE_LIST_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const context = await getAuthContext();
    const result = await this.useCases.listSubscriptionUpgradesUseCase.execute({
      context,
    });
    return HttpResultHandler.fromResult(result, {
      message: "Daftar pengajuan upgrade paket langganan berhasil diambil",
    });
  }

  public async reviewSubscriptionUpgrade(
    req: Request,
    requestId: string,
  ): Promise<Response> {
    if (!this.useCases.reviewSubscriptionUpgradeUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan review upgrade langganan belum dikonfigurasi", {
          code: "ERR_SUBSCRIPTION_UPGRADE_REVIEW_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const idRes = RouteParamHelper.getUuidParam({ requestId }, "requestId");
    if (idRes.isFailure) {
      return HttpResultHandler.fromError(idRes.getError());
    }

    const context = await getAuthContext();
    const parsed = await parseRequestBody(req, reviewSubscriptionUpgradeSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.reviewSubscriptionUpgradeUseCase.execute(
      {
        context,
        requestId: idRes.getValue(),
        dto: parsed.getValue(),
      },
    );
    return HttpResultHandler.fromResult(result, {
      message: "Review pengajuan upgrade paket berhasil diproses",
    });
  }

  public async updateTenantSubscription(
    req: Request,
    tenantId: string,
  ): Promise<Response> {
    if (!this.useCases.updateTenantSubscriptionUseCase) {
      return HttpResultHandler.fromError(
        new AppError("Layanan ubah paket langganan belum dikonfigurasi", {
          code: "ERR_TENANT_SUBSCRIPTION_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const idRes = RouteParamHelper.getUuidParam({ id: tenantId }, "id");
    if (idRes.isFailure) {
      return HttpResultHandler.fromError(idRes.getError());
    }

    const context = await getAuthContext();
    const parsed = await parseRequestBody(req, updateTenantSubscriptionSchema);
    if (parsed.isFailure) {
      return HttpResultHandler.fromError(parsed.getError());
    }

    const result = await this.useCases.updateTenantSubscriptionUseCase.execute({
      context,
      tenantId: idRes.getValue(),
      dto: parsed.getValue(),
    });
    return HttpResultHandler.fromResult(result, {
      message: "Paket langganan masjid berhasil diperbarui",
    });
  }
}
