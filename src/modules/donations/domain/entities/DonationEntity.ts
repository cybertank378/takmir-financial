import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { Money } from "@/modules/journals/domain/value-objects/Money";

export type DonationPaymentMethod = "QRIS" | "VIRTUAL_ACCOUNT";
export type DonationStatus = "PENDING" | "PAID" | "EXPIRED" | "FAILED";

export interface DonationEntityProps extends BaseEntityProps {
  campaignId: string;
  donorName: string;
  isAnonymous: boolean;
  amount: Money;
  paymentMethod: DonationPaymentMethod;
  status: DonationStatus;
  paymentUrl?: string | null;
  qrString?: string | null;
  expiresAt?: Date | null;
  paidAt?: Date | null;
}

export class DonationEntity extends BaseEntity<DonationEntityProps> {
  private constructor(props: DonationEntityProps) {
    super(props);
  }

  public static create(props: DonationEntityProps): DonationEntity {
    return new DonationEntity(props);
  }

  public get campaignId(): string {
    return this.props.campaignId;
  }

  public get donorName(): string {
    return this.props.isAnonymous ? "Hamba Allah" : this.props.donorName;
  }

  public get rawDonorName(): string {
    return this.props.donorName;
  }

  public get isAnonymous(): boolean {
    return this.props.isAnonymous;
  }

  public get amount(): Money {
    return this.props.amount;
  }

  public get paymentMethod(): DonationPaymentMethod {
    return this.props.paymentMethod;
  }

  public get status(): DonationStatus {
    return this.props.status;
  }

  public get paymentUrl(): string | null | undefined {
    return this.props.paymentUrl;
  }

  public get qrString(): string | null | undefined {
    return this.props.qrString;
  }

  public get expiresAt(): Date | null | undefined {
    return this.props.expiresAt;
  }

  public get paidAt(): Date | null | undefined {
    return this.props.paidAt;
  }
}
