import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { Money } from "@/modules/journals/domain/value-objects/Money";

export interface JournalLineEntityProps extends BaseEntityProps {
  accountId: string;
  fundId: string;
  debit: Money;
  credit: Money;
  memo?: string | null;
}

export class JournalLineEntity extends BaseEntity<JournalLineEntityProps> {
  private constructor(props: JournalLineEntityProps) {
    super(props);
  }

  public static create(props: JournalLineEntityProps): JournalLineEntity {
    return new JournalLineEntity(props);
  }

  public get accountId(): string {
    return this.props.accountId;
  }

  public get fundId(): string {
    return this.props.fundId;
  }

  public get debit(): Money {
    return this.props.debit;
  }

  public get credit(): Money {
    return this.props.credit;
  }

  public get memo(): string | null | undefined {
    return this.props.memo;
  }
}
