import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { Money } from "@/modules/journals/domain/value-objects/Money";

export type FundRestrictionType = "UNRESTRICTED" | "RESTRICTED";

export interface FundEntityProps extends BaseEntityProps {
  code: string;
  name: string;
  restrictionType: FundRestrictionType;
  balance: Money;
  isActive: boolean;
}

export class FundEntity extends BaseEntity<FundEntityProps> {
  private constructor(props: FundEntityProps) {
    super(props);
  }

  public static create(props: FundEntityProps): FundEntity {
    return new FundEntity(props);
  }

  public get code(): string {
    return this.props.code;
  }

  public get name(): string {
    return this.props.name;
  }

  public get restrictionType(): FundRestrictionType {
    return this.props.restrictionType;
  }

  public get balance(): Money {
    return this.props.balance;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }
}
