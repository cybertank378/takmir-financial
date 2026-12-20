import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { UpdateTenantSubscriptionRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { assertPlatformAccess } from "@/security/scopeGuard";

export interface UpdateTenantSubscriptionInput {
  readonly context: AuthorizationContext | null | undefined;
  readonly tenantId: string;
  readonly dto: UpdateTenantSubscriptionRequestDTO;
}

export class UpdateTenantSubscriptionUseCase extends BaseUseCase<
  UpdateTenantSubscriptionInput,
  MosqueResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: UpdateTenantSubscriptionInput,
  ): Promise<Result<MosqueResponseDTO, AppError>> {
    const guard = assertPlatformAccess(input.context, ["SUPER_ADMIN"]);
    if (guard.isFailure) {
      return Result.fail(guard.getError());
    }

    if (!this.mosqueRepository.updateTenantSubscription) {
      return Result.fail(
        new AppError("Layanan ubah paket langganan tenant tidak tersedia", {
          code: "ERR_TENANT_SUBSCRIPTION_UNAVAILABLE",
          statusCode: 501,
        }),
      );
    }

    const res = await this.mosqueRepository.updateTenantSubscription(
      input.tenantId,
      input.dto,
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok(MosqueMapper.toResponseDTO(res.getValue()));
  }
}
