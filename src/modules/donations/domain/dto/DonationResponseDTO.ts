import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import type {
  DonationPaymentMethod,
  DonationStatus,
} from "@/modules/donations/domain/entities/DonationEntity";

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
