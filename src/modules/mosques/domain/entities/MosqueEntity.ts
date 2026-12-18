import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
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
  mosqueType?: MosqueType;
  slug: MosqueSlug;
  customDomain?: string | null;
  customDomainStatus?: CustomDomainStatus;
  customDomainVerifyToken?: string | null;
  customDomainVerifiedAt?: string | null;
  address?: string | null;
  region?: string | null;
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

  public get monthlyTransactions(): number {
    return this.props.monthlyTransactions ?? 0;
  }

  public get status(): MosqueStatus {
    return this.props.status;
  }
}
