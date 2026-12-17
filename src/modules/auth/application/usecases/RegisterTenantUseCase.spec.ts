import { describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { RegisterTenantUseCase } from "./RegisterTenantUseCase";

function createMockAuthRepo(): IAuthRepository {
  return {
    login: vi.fn(),
    registerTenant: vi.fn(),
    refreshToken: vi.fn(),
    logout: vi.fn(),
    verifyEmail: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  };
}

describe("RegisterTenantUseCase", () => {
  it("rejects reserved system slugs with DomainError", async () => {
    const repo = createMockAuthRepo();
    const useCase = new RegisterTenantUseCase(repo);

    const result = await useCase.execute({
      mosqueName: "Masjid Sistem",
      tenantSlug: "takmirdigital",
      fullName: "Admin",
      email: "admin@masjid.id",
      password: "password123",
    });

    expect(result.isFailure).toBe(true);
    expect(result.getError().code).toBe("ERR_RESERVED_TENANT_SLUG");
    expect(repo.registerTenant).not.toHaveBeenCalled();
  });

  it("normalizes inputs and delegates registration to repository", async () => {
    const repo = createMockAuthRepo();
    const session = AuthSession.create({
      id: "user-2",
      userId: "user-2",
      tenantId: "tenant-2",
      tenantSlug: "masjid-nurul-iman",
      role: "OWNER",
      fullName: "Ustadz Budi",
      email: "budi@masjid.id",
      accessToken: "jwt-2",
    });

    vi.mocked(repo.registerTenant).mockResolvedValue(Result.ok(session));

    const useCase = new RegisterTenantUseCase(repo);
    const result = await useCase.execute({
      mosqueName: "  Masjid Nurul Iman ",
      tenantSlug: " Masjid-Nurul-Iman ",
      fullName: " Ustadz Budi ",
      email: " Budi@Masjid.ID ",
      password: "password123",
      phone: " ",
    });

    expect(result.isSuccess).toBe(true);
    expect(repo.registerTenant).toHaveBeenCalledWith({
      mosqueName: "Masjid Nurul Iman",
      tenantSlug: "masjid-nurul-iman",
      fullName: "Ustadz Budi",
      email: "budi@masjid.id",
      password: "password123",
      phone: undefined,
    });
  });
});
