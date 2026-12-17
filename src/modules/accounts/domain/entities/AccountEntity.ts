import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";

export type AccountType =
  | "ASSET"
  | "LIABILITY"
  | "NET_ASSET"
  | "REVENUE"
  | "EXPENSE";

export type NormalBalance = "DEBIT" | "CREDIT";

export interface AccountEntityProps extends BaseEntityProps {
  fundId: string;
  parentId?: string | null;
  code: string;
  name: string;
  accountType: AccountType;
  normalBalance: NormalBalance;
  isSystem: boolean;
  isActive: boolean;
}

export class AccountEntity extends BaseEntity<AccountEntityProps> {
  private constructor(props: AccountEntityProps) {
    super(props);
  }

  public static create(props: AccountEntityProps): AccountEntity {
    return new AccountEntity(props);
  }

  public get fundId(): string {
    return this.props.fundId;
  }

  public get parentId(): string | null | undefined {
    return this.props.parentId;
  }

  public get code(): string {
    return this.props.code;
  }

  public get name(): string {
    return this.props.name;
  }

  public get accountType(): AccountType {
    return this.props.accountType;
  }

  public get normalBalance(): NormalBalance {
    return this.props.normalBalance;
  }

  public get isSystem(): boolean {
    return this.props.isSystem;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }
}
