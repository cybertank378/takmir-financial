import { ForgotPasswordUseCase } from "@/modules/auth/application/usecases/ForgotPasswordUseCase";
import { LoginUseCase } from "@/modules/auth/application/usecases/LoginUseCase";
import { LogoutUseCase } from "@/modules/auth/application/usecases/LogoutUseCase";
import { RefreshTokenUseCase } from "@/modules/auth/application/usecases/RefreshTokenUseCase";
import { RegisterTenantUseCase } from "@/modules/auth/application/usecases/RegisterTenantUseCase";
import { ResetPasswordUseCase } from "@/modules/auth/application/usecases/ResetPasswordUseCase";
import { VerifyEmailUseCase } from "@/modules/auth/application/usecases/VerifyEmailUseCase";
import { AuthController } from "@/modules/auth/infrastructure/http/AuthController";
import { AuthRepository } from "@/modules/auth/infrastructure/repo/AuthRepository";

export function createAuthController(): AuthController {
  const authRepository = new AuthRepository();

  return new AuthController({
    loginUseCase: new LoginUseCase(authRepository),
    registerTenantUseCase: new RegisterTenantUseCase(authRepository),
    refreshTokenUseCase: new RefreshTokenUseCase(authRepository),
    logoutUseCase: new LogoutUseCase(authRepository),
    verifyEmailUseCase: new VerifyEmailUseCase(authRepository),
    forgotPasswordUseCase: new ForgotPasswordUseCase(authRepository),
    resetPasswordUseCase: new ResetPasswordUseCase(authRepository),
  });
}
