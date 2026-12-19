import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { JournalLineEntity } from "@/modules/journals/domain/entities/JournalLineEntity";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export type JournalEntryStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "POSTED"
  | "REJECTED";

export type JournalSourceType =
  | "INCOME"
  | "EXPENSE"
  | "TRANSFER"
  | "REVERSAL"
  | "ADJUSTMENT"
  | (string & {});

export interface JournalEntryEntityProps extends BaseEntityProps {
  entryNumber: string;
  transactionDate: Date;
  description: string;
  sourceType: JournalSourceType;
  status: JournalEntryStatus;
  receiptDocumentId?: string | null;
  reversedEntryId?: string | null;
  rejectionReason?: string | null;
  lines: readonly JournalLineEntity[];
}

export class JournalEntryEntity extends BaseEntity<JournalEntryEntityProps> {
  private constructor(props: JournalEntryEntityProps) {
    super(props);
  }

  public static create(props: JournalEntryEntityProps): JournalEntryEntity {
    return new JournalEntryEntity(props);
  }

  public get entryNumber(): string {
    return this.props.entryNumber;
  }

  public get transactionDate(): Date {
    return this.props.transactionDate;
  }

  public get description(): string {
    return this.props.description;
  }

  public get sourceType(): JournalSourceType {
    return this.props.sourceType;
  }

  public get status(): JournalEntryStatus {
    return this.props.status;
  }

  public get receiptDocumentId(): string | null | undefined {
    return this.props.receiptDocumentId;
  }

  public get reversedEntryId(): string | null | undefined {
    return this.props.reversedEntryId;
  }

  public get rejectionReason(): string | null | undefined {
    return this.props.rejectionReason;
  }

  public get lines(): readonly JournalLineEntity[] {
    return this.props.lines;
  }

  public totalDebit(): Money {
    return this.props.lines.reduce(
      (acc, line) => acc.add(line.debit),
      Money.zero(),
    );
  }

  public totalCredit(): Money {
    return this.props.lines.reduce(
      (acc, line) => acc.add(line.credit),
      Money.zero(),
    );
  }

  public isPosted(): boolean {
    return this.props.status === "POSTED";
  }

  public isReversed(): boolean {
    return Boolean(this.props.reversedEntryId);
  }
}
