import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { SubscriptionUpgradeRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { SubscriptionUpgradeResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";

export interface RequestSubscriptionUpgradeInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly dto: SubscriptionUpgradeRequestDTO;
}

const OWNER_ROLES = new Set(["OWNER", "KETUA_DKM"]);

export class RequestSubscriptionUpgradeUseCase extends BaseUseCase<
  RequestSubscriptionUpgradeInput,
  SubscriptionUpgradeResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: RequestSubscriptionUpgradeInput,
  ): Promise<Result<SubscriptionUpgradeResponseDTO, AppError>> {
    if (!input.context?.userId) {
      return Result.fail(
        new AppError("Autentikasi diperlukan", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    const role = input.context.role.trim().toUpperCase();
    if (!OWNER_ROLES.has(role) || !input.context.tenantId) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) masjid yang dapat mengajukan upgrade paket langganan",
          { code: "ERR_FORBIDDEN_SUBSCRIPTION_UPGRADE", statusCode: 403 },
        ),
      );
    }

    if (!this.mosqueRepository.requestSubscriptionUpgrade) {
      return Result.fail(
        new AppError("Layanan pengajuan upgrade langganan belum tersedia", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 501,
        }),
      );
    }

    return this.mosqueRepository.requestSubscriptionUpgrade(input.dto);
  }
}
