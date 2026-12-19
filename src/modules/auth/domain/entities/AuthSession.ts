import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";

export interface AuthSessionProps extends BaseEntityProps {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  role: string;
  platformRole?: string;
  isPlatformRole?: boolean;
  isDemo?: boolean;
  onboardingRequired?: boolean;
  mosqueName?: string | null;
  mosqueType?: string | null;
  tenantStatus?: string | null;
  planCode?: string | null;
  subscriptionStatus?: string | null;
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

  public get platformRole(): string {
    return this.props.platformRole ?? this.props.role;
  }

  public get isPlatformRole(): boolean {
    return Boolean(this.props.isPlatformRole);
  }

  public get isDemo(): boolean {
    return Boolean(this.props.isDemo);
  }

  public get onboardingRequired(): boolean {
    return Boolean(this.props.onboardingRequired);
  }

  public get mosqueName(): string | null {
    return this.props.mosqueName ?? null;
  }

  public get mosqueType(): string | null {
    return this.props.mosqueType ?? null;
  }

  public get tenantStatus(): string | null {
    return this.props.tenantStatus ?? null;
  }

  public get planCode(): string | null {
    return this.props.planCode ?? null;
  }

  public get subscriptionStatus(): string | null {
    return this.props.subscriptionStatus ?? null;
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
