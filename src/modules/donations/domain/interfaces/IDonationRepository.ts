import type { PaginatedResultDTO } from "@/core/base/PaginationDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  CreateCampaignRequestDTO,
  CreateDonationCheckoutRequestDTO,
  CreatePledgeRequestDTO,
  GetDonorAnnualSummaryQueryDTO,
  PaginateCampaignsQueryDTO,
  PaginateDonationsQueryDTO,
  PaginatePledgesQueryDTO,
} from "@/modules/donations/domain/dto/DonationRequestDTO";
import type {
  DonationReceiptResponseDTO,
  DonorAnnualSummaryResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import type {
  CampaignEntity,
  CampaignStatus,
} from "@/modules/donations/domain/entities/CampaignEntity";
import type { DonationEntity } from "@/modules/donations/domain/entities/DonationEntity";
import type { PledgeEntity } from "@/modules/donations/domain/entities/PledgeEntity";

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
  getDonationReceipt(
    id: string,
  ): Promise<Result<DonationReceiptResponseDTO | null, AppError>>;
  getDonorAnnualSummary(
    query: GetDonorAnnualSummaryQueryDTO,
  ): Promise<Result<DonorAnnualSummaryResponseDTO, AppError>>;
  createPledge(
    dto: CreatePledgeRequestDTO,
    idempotencyKey?: string,
  ): Promise<Result<PledgeEntity, AppError>>;
  paginatePledges(
    query: PaginatePledgesQueryDTO,
  ): Promise<Result<PaginatedResultDTO<PledgeEntity>, AppError>>;
}
