import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { MosqueStatus } from "@/modules/mosques/domain/entities/MosqueEntity";

export interface UpdateMosqueProfileRequestDTO {
  name?: string;
  slug?: string;
  customDomain?: string | null;
  address?: string | null;
  timezone?: string;
  approvalThreshold?: number;
  publicTransparencyEnabled?: boolean;
  version?: number;
}

export interface SetCustomDomainRequestDTO {
  customDomain: string;
}

export interface SubscriptionUpgradeRequestDTO {
  targetPlan: "PRO" | "ENTERPRISE";
  notes?: string;
}

export interface ReviewSubscriptionUpgradeRequestDTO {
  action: "APPROVE" | "REJECT";
  reason?: string;
}

export interface UpdateTenantSubscriptionRequestDTO {
  planCode: "FREE" | "PRO" | "ENTERPRISE";
  subscriptionStatus: "ACTIVE" | "TRIAL" | "PAST_DUE" | "CANCELED";
}

export interface UpdateMosqueStatusRequestDTO {
  status: Extract<
    MosqueStatus,
    "ACTIVE" | "SUSPENDED" | "PENDING" | "INACTIVE"
  >;
  reason?: string;
}

export interface PaginateMosquesQueryDTO extends PaginationQueryDTO {
  status?: string;
}
