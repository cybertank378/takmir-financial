import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { AuthMapper } from "@/modules/auth/domain/mappers/AuthMapper";
import type { SessionUser } from "@/security/AuthContext";

export class GetCurrentSessionUseCase {
  constructor(private readonly repository: IAuthRepository) {}

  public async execute(
    current: SessionUser,
  ): Promise<Result<AuthSession, AppError>> {
    const baseSession = AuthSession.create({
      id: current.userId,
      userId: current.userId,
      tenantId: current.tenantId ?? "",
      tenantSlug: current.tenantSlug ?? "",
      role: current.role,
      platformRole: current.platformRole ?? current.role,
      isPlatformRole: current.isPlatformRole,
      onboardingRequired: current.onboardingRequired,
      mosqueName: current.mosqueName ?? null,
      mosqueType: current.mosqueType ?? null,
      tenantStatus: current.tenantStatus ?? null,
      planCode: current.planCode ?? null,
      subscriptionStatus: current.subscriptionStatus ?? null,
      fullName: current.name ?? "",
      email: current.email ?? "",
      accessToken: current.accessToken,
      expiresAt: current.expiresAt,
    });

    if (!this.repository.getTenantSession || !current.accessToken) {
      return Result.ok(baseSession);
    }

    const enrichedRes = await this.repository.getTenantSession(
      current.accessToken,
    );
    if (enrichedRes.isFailure) {
      // Tetap kembalikan sesi yang ada jika endpoint enrichment sedang tidak dapat dijangkau
      return Result.ok(baseSession);
    }

    return Result.ok(
      AuthMapper.mergeTenantSession(baseSession, enrichedRes.getValue()),
    );
  }
}
