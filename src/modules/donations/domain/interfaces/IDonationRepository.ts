import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  CreateCampaignRequestDTO,
  CreateDonationCheckoutRequestDTO,
  PaginateCampaignsQueryDTO,
  PaginateDonationsQueryDTO,
} from "@/modules/donations/domain/dto/DonationRequestDTO";
import type {
  CampaignEntity,
  CampaignStatus,
} from "@/modules/donations/domain/entities/CampaignEntity";
import type { DonationEntity } from "@/modules/donations/domain/entities/DonationEntity";

export interface IDonationRepository {
  paginateCampaigns(
    query: PaginateCampaignsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<CampaignEntity>, AppError>>;
  getCampaignById(id: string): Promise<Result<CampaignEntity | null, AppError>>;
  createCampaign(
    dto: CreateCampaignRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<CampaignEntity, AppError>>;
  updateCampaignStatus(
    id: string,
    status: CampaignStatus,
  ): Promise<Result<CampaignEntity, AppError>>;
  paginateDonations(
    query: PaginateDonationsQueryDTO,
  ): Promise<Result<PaginatedResultDTO<DonationEntity>, AppError>>;
  createDonationCheckout(
    dto: CreateDonationCheckoutRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<DonationEntity, AppError>>;
  getDonationById(id: string): Promise<Result<DonationEntity | null, AppError>>;
}
