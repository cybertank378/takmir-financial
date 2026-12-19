import { ChangePasswordUseCase } from "@/modules/auth/application/usecases/ChangePasswordUseCase";
import { DemoLoginUseCase } from "@/modules/auth/application/usecases/DemoLoginUseCase";
import { ForgotPasswordUseCase } from "@/modules/auth/application/usecases/ForgotPasswordUseCase";
import { GetCurrentSessionUseCase } from "@/modules/auth/application/usecases/GetCurrentSessionUseCase";
import { GetDemoPersonasUseCase } from "@/modules/auth/application/usecases/GetDemoPersonasUseCase";
import { GetTenantContextUseCase } from "@/modules/auth/application/usecases/GetTenantContextUseCase";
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
    changePasswordUseCase: new ChangePasswordUseCase(authRepository),
    getCurrentSessionUseCase: new GetCurrentSessionUseCase(authRepository),
    getTenantContextUseCase: new GetTenantContextUseCase(authRepository),
    getDemoPersonasUseCase: new GetDemoPersonasUseCase(authRepository),
    demoLoginUseCase: new DemoLoginUseCase(authRepository),
  });
}
