import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { Money } from "@/modules/journals/domain/value-objects/Money";

export type CampaignStatus = "ACTIVE" | "PAUSED" | "COMPLETED";

export interface CampaignEntityProps extends BaseEntityProps {
  tenantId: string;
  fundId: string;
  title: string;
  slug: string;
  description?: string | null;
  targetAmount: Money;
  collectedAmount: Money;
  status: CampaignStatus;
  startDate: Date;
  endDate?: Date | null;
  qrisPayload?: string | null;
}

export class CampaignEntity extends BaseEntity<CampaignEntityProps> {
  private constructor(props: CampaignEntityProps) {
    super(props);
  }

  public static create(props: CampaignEntityProps): CampaignEntity {
    return new CampaignEntity(props);
  }

  public get tenantId(): string {
    return this.props.tenantId;
  }

  public get fundId(): string {
    return this.props.fundId;
  }

  public get title(): string {
    return this.props.title;
  }

  public get slug(): string {
    return this.props.slug;
  }

  public get description(): string | null | undefined {
    return this.props.description;
  }

  public get targetAmount(): Money {
    return this.props.targetAmount;
  }

  public get collectedAmount(): Money {
    return this.props.collectedAmount;
  }

  public get status(): CampaignStatus {
    return this.props.status;
  }

  public get startDate(): Date {
    return this.props.startDate;
  }

  public get endDate(): Date | null | undefined {
    return this.props.endDate;
  }

  public get qrisPayload(): string | null | undefined {
    return this.props.qrisPayload;
  }

  public progressPercentage(): number {
    if (this.props.targetAmount.amount <= 0) {
      return 0;
    }
    const raw =
      (this.props.collectedAmount.amount / this.props.targetAmount.amount) *
      100;
    return Math.min(100, Math.round(raw * 10) / 10);
  }
}
