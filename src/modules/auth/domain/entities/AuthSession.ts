import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";

export interface AuthSessionProps extends BaseEntityProps {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  role: string;
  fullName: string;
  email: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
}

export class AuthSession extends BaseEntity<AuthSessionProps> {
  private constructor(props: AuthSessionProps) {
    super(props);
  }

  public static create(props: AuthSessionProps): AuthSession {
    return new AuthSession(props);
  }

  public get userId(): string {
    return this.props.userId;
  }

  public get tenantId(): string {
    return this.props.tenantId;
  }

  public get tenantSlug(): string {
    return this.props.tenantSlug;
  }

  public get role(): string {
    return this.props.role;
  }

  public get fullName(): string {
    return this.props.fullName;
  }

  public get email(): string {
    return this.props.email;
  }

  public get accessToken(): string {
    return this.props.accessToken;
  }

  public get refreshToken(): string | undefined {
    return this.props.refreshToken;
  }

  public get expiresAt(): number | undefined {
    return this.props.expiresAt;
  }
}
