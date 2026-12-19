import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { LtmnuRegistrationTier } from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import type { MosqueSlug } from "@/modules/mosques/domain/value-objects/MosqueSlug";

export type MosqueStatus =
  | "ACTIVE"
  | "PENDING"
  | "INACTIVE"
  | "SUSPENDED"
  | (string & {});

export type MosqueType = "MASJID" | "MUSHOLLA";

export type SubscriptionStatus = "ACTIVE" | "INACTIVE" | (string & {});

export type CustomDomainStatus =
  | "UNCONFIGURED"
  | "PENDING_DNS"
  | "VERIFIED"
  | "FAILED";

export interface MosqueEntityProps extends BaseEntityProps {
  name: string;
  mosqueCode?: string | null;
  ltmnuCode?: string | null;
  popularName?: string | null;
  mosqueType?: MosqueType;
  simasRegistered?: boolean;
  simasNumber?: string | null;
  foundedYear?: number | null;
  slug: MosqueSlug;
  customDomain?: string | null;
  customDomainStatus?: CustomDomainStatus;
  customDomainVerifyToken?: string | null;
  customDomainVerifiedAt?: string | null;
  address?: string | null;
  fullAddress?: string | null;
  postalCode?: string | null;
  districtCode?: string | null;
  districtName?: string | null;
  subDistrictCode?: string | null;
  subDistrictName?: string | null;
  region?: string | null;
  typology?: string | null;
  capacity?: number | null;
  keNuanIdentity?: string | null;
  verificationStatus?: string | null;
  publicationStatus?: string | null;
  verifiedAt?: string | null;
  publishedAt?: string | null;
  ltmnuTier?: LtmnuRegistrationTier;
  qrEligible?: boolean;
  publicProfileUrl?: string | null;
  completionPercentage?: number;
  phone?: string | null;
  email?: string | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone: string;
  approvalThreshold: number;
  publicTransparencyEnabled: boolean;
  planCode?: string;
  subscriptionStatus?: SubscriptionStatus;
  activatedBy?: string | null;
  syncedAt?: string | null;
  monthlyTransactions?: number;
  status: MosqueStatus;
}

export class MosqueEntity extends BaseEntity<MosqueEntityProps> {
  private constructor(props: MosqueEntityProps) {
    super(props);
  }

  public static create(props: MosqueEntityProps): MosqueEntity {
    return new MosqueEntity(props);
  }

  public get name(): string {
    return this.props.name;
  }

  public get mosqueName(): string {
    return this.props.name;
  }

  public get mosqueCode(): string | null {
    return this.props.mosqueCode ?? null;
  }

  public get ltmnuCode(): string | null {
    return this.props.ltmnuCode ?? this.props.mosqueCode ?? null;
  }

  public get popularName(): string | null {
    return this.props.popularName ?? null;
  }

  public get simasRegistered(): boolean {
    return Boolean(this.props.simasRegistered);
  }

  public get simasNumber(): string | null {
    return this.props.simasNumber ?? null;
  }

  public get foundedYear(): number | null {
    return this.props.foundedYear ?? null;
  }

  public get fullAddress(): string | null {
    return this.props.fullAddress ?? this.props.address ?? null;
  }

  public get postalCode(): string | null {
    return this.props.postalCode ?? null;
  }

  public get districtCode(): string | null {
    return this.props.districtCode ?? null;
  }

  public get districtName(): string | null {
    return this.props.districtName ?? null;
  }

  public get subDistrictCode(): string | null {
    return this.props.subDistrictCode ?? null;
  }

  public get subDistrictName(): string | null {
    return this.props.subDistrictName ?? null;
  }

  public get typology(): string | null {
    return this.props.typology ?? null;
  }

  public get capacity(): number | null {
    return this.props.capacity ?? null;
  }

  public get keNuanIdentity(): string | null {
    return this.props.keNuanIdentity ?? null;
  }

  public get verificationStatus(): string | null {
    return this.props.verificationStatus ?? null;
  }

  public get publicationStatus(): string | null {
    return this.props.publicationStatus ?? null;
  }

  public get completionPercentage(): number {
    return this.props.completionPercentage ?? 0;
  }

  public get phone(): string | null {
    return this.props.phone ?? null;
  }

  public get email(): string | null {
    return this.props.email ?? null;
  }

  public get googleMapsUrl(): string | null {
    return this.props.googleMapsUrl ?? null;
  }

  public get mosqueType(): MosqueType {
    return this.props.mosqueType ?? "MASJID";
  }

  public get slug(): MosqueSlug {
    return this.props.slug;
  }

  public get customDomain(): string | null {
    return this.props.customDomain ?? null;
  }

  public get customDomainStatus(): CustomDomainStatus {
    return (
      this.props.customDomainStatus ??
      (this.props.customDomain ? "PENDING_DNS" : "UNCONFIGURED")
    );
  }

  public get customDomainVerifyToken(): string | null {
    return this.props.customDomainVerifyToken ?? null;
  }

  public get customDomainVerifiedAt(): string | null {
    return this.props.customDomainVerifiedAt ?? null;
  }

  public get address(): string | null {
    return this.props.address ?? null;
  }

  public get region(): string | null {
    return this.props.region ?? null;
  }

  public get latitude(): number | null {
    return this.props.latitude ?? null;
  }

  public get longitude(): number | null {
    return this.props.longitude ?? null;
  }

  public get timezone(): string {
    return this.props.timezone;
  }

  public get approvalThreshold(): number {
    return this.props.approvalThreshold;
  }

  public get publicTransparencyEnabled(): boolean {
    return this.props.publicTransparencyEnabled;
  }

  public get planCode(): string {
    return this.props.planCode ?? "FREE";
  }

  public get subscriptionPlan(): string {
    return this.planCode;
  }

  public get subscriptionStatus(): SubscriptionStatus {
    return this.props.subscriptionStatus ?? "INACTIVE";
  }

  public get activatedBy(): string | null {
    return this.props.activatedBy ?? null;
  }

  public get syncedAt(): string | null {
    return this.props.syncedAt ?? null;
  }

  public get verifiedAt(): string | null {
    return this.props.verifiedAt ?? null;
  }

  public get publishedAt(): string | null {
    return this.props.publishedAt ?? null;
  }

  public get ltmnuTier(): LtmnuRegistrationTier {
    return this.props.ltmnuTier ?? "T1";
  }

  public get qrEligible(): boolean {
    return Boolean(this.props.qrEligible);
  }

  public get publicProfileUrl(): string | null {
    return this.props.publicProfileUrl ?? null;
  }

  public get monthlyTransactions(): number {
    return this.props.monthlyTransactions ?? 0;
  }

  public get status(): MosqueStatus {
    return this.props.status;
  }
}
