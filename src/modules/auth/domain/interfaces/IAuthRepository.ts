import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type {
  ChangePasswordRequestDTO,
  DemoLoginRequestDTO,
  ForgotPasswordRequestDTO,
  LoginRequestDTO,
  LogoutRequestDTO,
  RefreshTokenRequestDTO,
  RegisterTenantRequestDTO,
  ResetPasswordRequestDTO,
  VerifyEmailRequestDTO,
} from "@/modules/auth/domain/dto/AuthRequestDTO";
import type {
  AuthMessageResponseDTO,
  BackendTenantSessionPayload,
  DemoPersonaDTO,
  PublicTenantIdentityDTO,
} from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { AuthSession } from "@/modules/auth/domain/entities/AuthSession";

export interface IAuthRepository {
  login(dto: LoginRequestDTO): Promise<Result<AuthSession, AppError>>;
  registerTenant(
    dto: RegisterTenantRequestDTO,
  ): Promise<Result<AuthSession, AppError>>;
  refreshToken(
    dto: RefreshTokenRequestDTO,
  ): Promise<Result<AuthSession, AppError>>;
  logout(dto: LogoutRequestDTO): Promise<Result<void, AppError>>;
  verifyEmail(
    dto: VerifyEmailRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>>;
  forgotPassword(
    dto: ForgotPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>>;
  resetPassword(
    dto: ResetPasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>>;
  changePassword?(
    dto: ChangePasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>>;
  getTenantSession?(
    accessToken: string,
  ): Promise<Result<BackendTenantSessionPayload, AppError>>;
  getPublicTenantIdentity?(
    slug: string,
  ): Promise<Result<PublicTenantIdentityDTO | null, AppError>>;
  getDemoPersonas?(): Promise<Result<DemoPersonaDTO[], AppError>>;
  demoLogin?(dto: DemoLoginRequestDTO): Promise<Result<AuthSession, AppError>>;
}
