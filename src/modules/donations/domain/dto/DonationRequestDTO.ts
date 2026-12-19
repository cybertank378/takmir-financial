import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import type {
  DonationPaymentMethod,
  DonationStatus,
} from "@/modules/donations/domain/entities/DonationEntity";
import type {
  PledgeFrequency,
  PledgeStatus,
} from "@/modules/donations/domain/entities/PledgeEntity";

export interface PaginateCampaignsQueryDTO extends PaginationQueryDTO {
  status?: CampaignStatus;
  fundId?: string;
}

export interface CreateCampaignRequestDTO {
  fundId: string;
  title: string;
  slug?: string;
  description?: string | null;
  targetAmount: number;
  startDate: string;
  endDate?: string | null;
  qrisPayload?: string | null;
}

export interface UpdateCampaignStatusRequestDTO {
  status: CampaignStatus;
}

export interface PaginateDonationsQueryDTO extends PaginationQueryDTO {
  campaignId?: string;
  status?: DonationStatus;
  paymentMethod?: DonationPaymentMethod;
}

export interface CreateDonationCheckoutRequestDTO {
  campaignId: string;
  donorName: string;
  isAnonymous?: boolean;
  amount: number;
  paymentMethod: DonationPaymentMethod;
  donorEmail?: string;
  donorPhone?: string;
}

export interface CreatePledgeRequestDTO {
  campaignId: string;
  donorName: string;
  donorContact?: string | null;
  amount: number;
  frequency: PledgeFrequency;
  nextDueDate: string;
}

export interface PaginatePledgesQueryDTO extends PaginationQueryDTO {
  campaignId?: string;
  frequency?: PledgeFrequency;
  status?: PledgeStatus;
}

export interface GetDonorAnnualSummaryQueryDTO {
  donorName: string;
  year: number;
}
