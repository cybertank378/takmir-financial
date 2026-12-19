import type { Money } from "@/core/domain/Money";

export type PledgeFrequency = "WEEKLY" | "MONTHLY" | "YEARLY";
export type PledgeStatus = "ACTIVE" | "PAUSED" | "COMPLETED";

export interface PledgeProps {
  readonly id: string;
  readonly tenantId: string;
  readonly campaignId: string;
  readonly donorName: string;
  readonly donorContact: string | null;
  readonly amount: Money;
  readonly frequency: PledgeFrequency;
  readonly status: PledgeStatus;
  readonly nextDueDate: string;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export class PledgeEntity {
  public readonly id: string;
  public readonly tenantId: string;
  public readonly campaignId: string;
  public readonly donorName: string;
  public readonly donorContact: string | null;
  public readonly amount: Money;
  public readonly frequency: PledgeFrequency;
  public readonly status: PledgeStatus;
  public readonly nextDueDate: string;
  public readonly createdAt?: string;
  public readonly updatedAt?: string;

  constructor(props: PledgeProps) {
    this.id = props.id;
    this.tenantId = props.tenantId;
    this.campaignId = props.campaignId;
    this.donorName = props.donorName;
    this.donorContact = props.donorContact;
    this.amount = props.amount;
    this.frequency = props.frequency;
    this.status = props.status;
    this.nextDueDate = props.nextDueDate;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public isActive(): boolean {
    return this.status === "ACTIVE";
  }
}
