import { BaseController } from "@/core/base/BaseController";
import { parseRequestBody } from "@/core/response/validationHelper";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { parseQueryParams } from "@/core/utils/QueryParams";
import { RouteParamHelper } from "@/core/utils/RouteParamHelper";
import type { GetMosqueProfileUseCase } from "@/modules/mosques/application/usecases/GetMosqueProfileUseCase";
import type { PaginateMosquesUseCase } from "@/modules/mosques/application/usecases/PaginateMosquesUseCase";
import type { UpdateMosqueProfileUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueProfileUseCase";
import { updateMosqueProfileSchema } from "@/modules/mosques/infrastructure/validators/mosque.validator";
import { getAuthContext } from "@/security/AuthContext";

export interface MosqueUseCases {
  getMosqueProfileUseCase: GetMosqueProfileUseCase;
  updateMosqueProfileUseCase: UpdateMosqueProfileUseCase;
  paginateMosquesUseCase: PaginateMosquesUseCase;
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
}
