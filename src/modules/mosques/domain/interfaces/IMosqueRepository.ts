import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  PaginateMosquesQueryDTO,
  ReviewSubscriptionUpgradeRequestDTO,
  SubscriptionUpgradeRequestDTO,
  UpdateMosqueProfileRequestDTO,
  UpdateMosqueStatusRequestDTO,
  UpdateTenantSubscriptionRequestDTO,
} from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type {
  SubscriptionUpgradeItemDTO,
  SubscriptionUpgradeResponseDTO,
  SyncMosquesResponseDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";

export interface IMosqueRepository {
  getMyMosqueProfile(): Promise<Result<MosqueEntity, AppError>>;
  refreshMyMasterProfile?(): Promise<Result<MosqueEntity, AppError>>;
  updateMyMosqueProfile(
    dto: UpdateMosqueProfileRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>>;
  getById(id: string): Promise<Result<MosqueEntity | null, AppError>>;
  updateById(
    id: string,
    dto: UpdateMosqueProfileRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>>;
  paginate(
    query: PaginateMosquesQueryDTO,
  ): Promise<Result<PaginatedResultDTO<MosqueEntity>, AppError>>;
  updateStatus?(
    id: string,
    dto: UpdateMosqueStatusRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>>;
  syncMosques?(): Promise<Result<SyncMosquesResponseDTO, AppError>>;
  setCustomDomain?(
    domain: string,
    verifyToken: string,
  ): Promise<Result<MosqueEntity, AppError>>;
  verifyCustomDomain?(): Promise<Result<MosqueEntity, AppError>>;
  removeCustomDomain?(): Promise<Result<MosqueEntity, AppError>>;
  requestSubscriptionUpgrade?(
    dto: SubscriptionUpgradeRequestDTO,
  ): Promise<Result<SubscriptionUpgradeResponseDTO, AppError>>;
  listMySubscriptionUpgrades?(): Promise<
    Result<readonly SubscriptionUpgradeItemDTO[], AppError>
  >;
  listAdminSubscriptionUpgrades?(): Promise<
    Result<readonly SubscriptionUpgradeItemDTO[], AppError>
  >;
  reviewSubscriptionUpgrade?(
    requestId: string,
    dto: ReviewSubscriptionUpgradeRequestDTO,
  ): Promise<Result<SubscriptionUpgradeItemDTO, AppError>>;
  updateTenantSubscription?(
    tenantId: string,
    dto: UpdateTenantSubscriptionRequestDTO,
  ): Promise<Result<MosqueEntity, AppError>>;
}
