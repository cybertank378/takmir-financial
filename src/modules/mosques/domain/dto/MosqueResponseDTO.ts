import type {
  CustomDomainStatus,
  MosqueStatus,
  MosqueType,
  SubscriptionStatus,
} from "@/modules/mosques/domain/entities/MosqueEntity";

export interface CustomDomainDnsRecordDTO {
  type: "CNAME" | "TXT";
  host: string;
  value: string;
}

export interface CustomDomainSetupResponseDTO {
  customDomain: string;
  customDomainStatus: CustomDomainStatus;
  customDomainVerifyToken: string;
  customDomainVerifiedAt: string | null;
  dnsRecords: readonly CustomDomainDnsRecordDTO[];
}

export interface SyncMosquesResponseDTO {
  syncedCount: number;
  createdCount: number;
  updatedCount: number;
  syncedAt: string;
}

export interface MosqueResponseDTO {
  id: string;
  name: string;
  mosqueName: string;
  mosqueCode: string | null;
  mosqueType: MosqueType;
  slug: string;
  customDomain: string | null;
  customDomainStatus: CustomDomainStatus;
  customDomainVerifyToken: string | null;
  customDomainVerifiedAt: string | null;
  address: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string;
  approvalThreshold: number;
  publicTransparencyEnabled: boolean;
  planCode: string;
  subscriptionPlan: string;
  subscriptionStatus: SubscriptionStatus;
  activatedBy: string | null;
  syncedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  monthlyTransactions: number;
  status: MosqueStatus;
  version: number;
}

export interface BackendMosquePayload {
  id?: string;
  tenant_id?: string;
  tenantId?: string;
  name?: string;
  mosqueName?: string;
  mosque_name?: string;
  mosqueCode?: string | null;
  mosque_code?: string | null;
  mosqueType?: string | null;
  mosque_type?: string | null;
  slug: string;
  custom_domain?: string | null;
  customDomain?: string | null;
  custom_domain_status?: CustomDomainStatus;
  customDomainStatus?: CustomDomainStatus;
  custom_domain_verify_token?: string | null;
  customDomainVerifyToken?: string | null;
  custom_domain_verified_at?: string | null;
  customDomainVerifiedAt?: string | null;
  address?: string | null;
  region?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string;
  approval_threshold?: number;
  approvalThreshold?: number;
  public_transparency_enabled?: boolean;
  publicTransparencyEnabled?: boolean;
  plan_code?: string;
  planCode?: string;
  subscription_plan?: string;
  subscriptionPlan?: string;
  subscription_status?: SubscriptionStatus;
  subscriptionStatus?: SubscriptionStatus;
  activated_by?: string | null;
  activatedBy?: string | null;
  synced_at?: string | null;
  syncedAt?: string | null;
  monthly_transactions?: number;
  monthlyTransactions?: number;
  status?: MosqueStatus;
  version?: number;
  created_at?: string | null;
  createdAt?: string | null;
  updated_at?: string | null;
  updatedAt?: string | null;
}

export interface BackendPaginatedMosquesData {
  items?: BackendMosquePayload[];
  page?: number;
  limit?: number;
  total?: number;
  total_pages?: number;
  totalPages?: number;
}

export interface BackendSyncMosquesPayload {
  synced_count?: number;
  syncedCount?: number;
  created_count?: number;
  createdCount?: number;
  updated_count?: number;
  updatedCount?: number;
  synced_at?: string;
  syncedAt?: string;
}
