import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";

export interface UserMemberEntityProps extends BaseEntityProps {
  userId: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: TenantMemberRole;
  isActive: boolean;
  joinedAt: Date;
}

export class UserMemberEntity extends BaseEntity<UserMemberEntityProps> {
  private constructor(props: UserMemberEntityProps) {
    super(props);
  }

  public static create(props: UserMemberEntityProps): UserMemberEntity {
    return new UserMemberEntity(props);
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get fullName(): string {
    return this.props.fullName;
  }

  public get email(): string {
    return this.props.email;
  }

  public get phone(): string | null | undefined {
    return this.props.phone;
  }

  public get role(): TenantMemberRole {
    return this.props.role;
  }

  public get isActive(): boolean {
    return this.props.isActive;
  }

  public get joinedAt(): Date {
    return this.props.joinedAt;
  }
}
