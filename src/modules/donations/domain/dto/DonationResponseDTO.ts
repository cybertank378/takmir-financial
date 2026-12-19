import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import type {
  DonationPaymentMethod,
  DonationStatus,
} from "@/modules/donations/domain/entities/DonationEntity";
import type {
  PledgeFrequency,
  PledgeStatus,
} from "@/modules/donations/domain/entities/PledgeEntity";

export interface BackendCampaignPayload {
  id: string;
  tenant_id?: string;
  tenantId?: string;
  fund_id?: string;
  fundId?: string;
  title: string;
  slug: string;
  description?: string | null;
  target_amount?: number;
  targetAmount?: number;
  collected_amount?: number;
  collectedAmount?: number;
  status: CampaignStatus;
  start_date?: string;
  startDate?: string;
  end_date?: string | null;
  endDate?: string | null;
  qris_payload?: string | null;
  qrisPayload?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CampaignResponseDTO {
  id: string;
  tenantId: string;
  fundId: string;
  title: string;
  slug: string;
  description: string | null;
  targetAmount: number;
  formattedTargetAmount: string;
  collectedAmount: number;
  formattedCollectedAmount: string;
  progressPercentage: number;
  status: CampaignStatus;
  startDate: string;
  endDate: string | null;
  qrisPayload: string | null;
}

export interface BackendDonationPayload {
  id: string;
  campaign_id?: string;
  campaignId?: string;
  donor_name?: string;
  donorName?: string;
  is_anonymous?: boolean;
  isAnonymous?: boolean;
  amount: number;
  payment_method?: DonationPaymentMethod;
  paymentMethod?: DonationPaymentMethod;
  status: DonationStatus;
  payment_url?: string | null;
  paymentUrl?: string | null;
  qr_string?: string | null;
  qrString?: string | null;
  expires_at?: string | null;
  expiresAt?: string | null;
  paid_at?: string | null;
  paidAt?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DonationResponseDTO {
  id: string;
  campaignId: string;
  donorName: string;
  isAnonymous: boolean;
  amount: number;
  formattedAmount: string;
  paymentMethod: DonationPaymentMethod;
  status: DonationStatus;
  paymentUrl: string | null;
  qrString: string | null;
  expiresAt: string | null;
  paidAt: string | null;
}

export interface DonationReceiptResponseDTO {
  readonly receiptNumber: string;
  readonly donationId: string;
  readonly mosqueName: string;
  readonly mosqueAddress: string | null;
  readonly campaignTitle: string;
  readonly fundName: string;
  readonly fundRestrictionType: "UNRESTRICTED" | "RESTRICTED";
  readonly donorName: string;
  readonly isAnonymous: boolean;
  readonly amount: number;
  readonly formattedAmount: string;
  readonly paymentMethod: DonationPaymentMethod;
  readonly paidAt: string;
  readonly issuedAt: string;
}

export interface DonorAnnualSummaryItemDTO {
  readonly donationId: string;
  readonly receiptNumber: string;
  readonly campaignTitle: string;
  readonly fundName: string;
  readonly amount: number;
  readonly formattedAmount: string;
  readonly paidAt: string;
}

export interface DonorAnnualSummaryResponseDTO {
  readonly donorName: string;
  readonly year: number;
  readonly totalDonationsCount: number;
  readonly totalAmount: number;
  readonly formattedTotalAmount: string;
  readonly items: readonly DonorAnnualSummaryItemDTO[];
}

export interface BackendPledgePayload {
  readonly id: string;
  readonly tenant_id?: string;
  readonly tenantId?: string;
  readonly campaign_id?: string;
  readonly campaignId?: string;
  readonly donor_name?: string;
  readonly donorName?: string;
  readonly donor_contact?: string | null;
  readonly donorContact?: string | null;
  readonly amount: number;
  readonly frequency: PledgeFrequency;
  readonly status: PledgeStatus;
  readonly next_due_date?: string;
  readonly nextDueDate?: string;
  readonly created_at?: string;
  readonly updated_at?: string;
}

export interface PledgeResponseDTO {
  readonly id: string;
  readonly tenantId: string;
  readonly campaignId: string;
  readonly donorName: string;
  readonly donorContact: string | null;
  readonly amount: number;
  readonly formattedAmount: string;
  readonly frequency: PledgeFrequency;
  readonly status: PledgeStatus;
  readonly nextDueDate: string;
}
