import type {
  CustomDomainStatus,
  MosqueStatus,
  MosqueType,
  SubscriptionStatus,
} from "@/modules/mosques/domain/entities/MosqueEntity";
import type { LtmnuRegistrationTier } from "@/modules/mosques/domain/utils/ltmnuQrUtils";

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

export interface DistrictAdoptionRowDTO {
  readonly district: string;
  readonly totalTenants: number;
  readonly activeTenants: number;
  readonly pendingTenants: number;
  readonly subscribedTenants: number;
  readonly publicTransparencyCount: number;
  readonly adoptionPercent: number;
  readonly transparencyPercent: number;
}

export interface AdoptionStatsResponseDTO {
  readonly totalTenants: number;
  readonly activeTenants: number;
  readonly pendingTenants: number;
  readonly subscribedTenants: number;
  readonly publicTransparencyCount: number;
  readonly overallAdoptionPercent: number;
  readonly overallTransparencyPercent: number;
  readonly districts: readonly DistrictAdoptionRowDTO[];
}

export interface MosqueResponseDTO {
  id: string;
  name: string;
  mosqueName: string;
  mosqueCode: string | null;
  ltmnuCode?: string | null;
  popularName?: string | null;
  mosqueType: MosqueType;
  simasRegistered?: boolean;
  simasNumber?: string | null;
  foundedYear?: number | null;
  slug: string;
  customDomain: string | null;
  customDomainStatus: CustomDomainStatus;
  customDomainVerifyToken: string | null;
  customDomainVerifiedAt: string | null;
  address: string | null;
  fullAddress?: string | null;
  postalCode?: string | null;
  districtCode?: string | null;
  districtName?: string | null;
  subDistrictCode?: string | null;
  subDistrictName?: string | null;
  region: string | null;
  typology?: string | null;
  capacity?: number | null;
  keNuanIdentity?: string | null;
  verificationStatus?: string | null;
  publicationStatus?: string | null;
  completionPercentage?: number;
  phone?: string | null;
  email?: string | null;
  googleMapsUrl?: string | null;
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
  verifiedAt?: string | null;
  publishedAt?: string | null;
  ltmnuTier?: LtmnuRegistrationTier;
  qrEligible?: boolean;
  publicProfileUrl?: string | null;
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
  ltmnuCode?: string | null;
  ltmnu_code?: string | null;
  popularName?: string | null;
  popular_name?: string | null;
  mosqueType?: string | null;
  mosque_type?: string | null;
  simasRegistered?: boolean | null;
  simas_registered?: boolean | null;
  simasNumber?: string | null;
  simas_number?: string | null;
  foundedYear?: number | null;
  founded_year?: number | null;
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
  fullAddress?: string | null;
  full_address?: string | null;
  postalCode?: string | null;
  postal_code?: string | null;
  districtCode?: string | null;
  district_code?: string | null;
  districtName?: string | null;
  district_name?: string | null;
  subDistrictCode?: string | null;
  sub_district_code?: string | null;
  subDistrictName?: string | null;
  sub_district_name?: string | null;
  region?: string | null;
  typology?: string | null;
  capacity?: number | null;
  keNuanIdentity?: string | null;
  ke_nuan_identity?: string | null;
  verificationStatus?: string | null;
  verification_status?: string | null;
  publicationStatus?: string | null;
  publication_status?: string | null;
  completionPercentage?: number | null;
  completion_percentage?: number | null;
  phone?: string | null;
  email?: string | null;
  googleMapsUrl?: string | null;
  google_maps_url?: string | null;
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
  verified_at?: string | null;
  verifiedAt?: string | null;
  published_at?: string | null;
  publishedAt?: string | null;
  ltmnu_tier?: LtmnuRegistrationTier;
  ltmnuTier?: LtmnuRegistrationTier;
  qr_eligible?: boolean;
  qrEligible?: boolean;
  public_profile_url?: string | null;
  publicProfileUrl?: string | null;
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

export interface SubscriptionUpgradeResponseDTO {
  requestId: string;
  targetPlan: "PRO" | "ENTERPRISE";
  status: "REQUESTED" | "PENDING_REVIEW";
  requestedAt: string;
  message: string;
}

export interface SubscriptionUpgradeItemDTO {
  readonly id: string;
  readonly tenantId: string;
  readonly mosqueName: string;
  readonly mosqueSlug?: string | null;
  readonly currentPlan: "FREE" | "PRO" | "ENTERPRISE";
  readonly targetPlan: "PRO" | "ENTERPRISE";
  readonly status: "PENDING" | "APPROVED" | "REJECTED" | (string & {});
  readonly notes?: string | null;
  readonly reviewReason?: string | null;
  readonly requestedAt: string;
  readonly reviewedAt?: string | null;
}
