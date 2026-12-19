import type { Money } from "@/core/domain/Money";

export type BankTransactionStatus =
  | "PENDING"
  | "MATCHED"
  | "RECONCILED"
  | "IGNORED";

export interface BankTransactionProps {
  readonly id: string;
  readonly tenantId: string;
  readonly transactionDate: string;
  readonly amount: Money;
  readonly description: string;
  readonly referenceCode: string | null;
  readonly status: BankTransactionStatus;
  readonly matchConfidence: number | null;
  readonly matchedJournalId: string | null;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export class BankTransactionEntity {
  public readonly id: string;
  public readonly tenantId: string;
  public readonly transactionDate: string;
  public readonly amount: Money;
  public readonly description: string;
  public readonly referenceCode: string | null;
  public readonly status: BankTransactionStatus;
  public readonly matchConfidence: number | null;
  public readonly matchedJournalId: string | null;
  public readonly createdAt?: string;
  public readonly updatedAt?: string;

  constructor(props: BankTransactionProps) {
    this.id = props.id;
    this.tenantId = props.tenantId;
    this.transactionDate = props.transactionDate;
    this.amount = props.amount;
    this.description = props.description;
    this.referenceCode = props.referenceCode;
    this.status = props.status;
    this.matchConfidence = props.matchConfidence;
    this.matchedJournalId = props.matchedJournalId;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public isMatchable(): boolean {
    return this.status === "PENDING" || this.status === "MATCHED";
  }
}
