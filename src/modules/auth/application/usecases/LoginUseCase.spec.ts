import { describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { LoginUseCase } from "./LoginUseCase";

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

describe("LoginUseCase (Triple-A)", () => {
  it("menormalisasi email maupun username dan mengembalikan AuthSession ter-enrich", async () => {
    // Arrange
    const repo = createMockAuthRepo();
    const session = AuthSession.create({
      id: "user-1",
      userId: "user-1",
      tenantId: "tenant-1",
      tenantSlug: "al-ikhlas",
      role: "OWNER",
      platformRole: "PENGURUS_MASJID",
      isPlatformRole: false,
      onboardingRequired: false,
      fullName: "H. Ahmad",
      email: "ahmad@masjid.id",
      accessToken: "jwt-token",
    });

    vi.mocked(repo.login).mockResolvedValue(Result.ok(session));
    const useCase = new LoginUseCase(repo);

    // Act — login via email alias
    const emailRes = await useCase.execute({
      email: "  Ahmad@Masjid.ID ",
      password: "secret123",
    });

    // Act — login via username identifier
    const usernameRes = await useCase.execute({
      identifier: "  Bendahara_AlIkhlas ",
      password: "secret123",
    });

    // Assert
    expect(emailRes.isSuccess).toBe(true);
    expect(emailRes.getValue().role).toBe("OWNER");
    expect(repo.login).toHaveBeenCalledWith({
      identifier: "ahmad@masjid.id",
      email: "ahmad@masjid.id",
      password: "secret123",
    });
    expect(usernameRes.isSuccess).toBe(true);
    expect(repo.login).toHaveBeenCalledWith({
      identifier: "bendahara_alikhlas",
      email: "bendahara_alikhlas",
      password: "secret123",
    });
  });

  it("mendukung sesi onboardingRequired dan SUPER_ADMIN tanpa tenantId", async () => {
    // Arrange
    const repo = createMockAuthRepo();
    const useCase = new LoginUseCase(repo);
    vi.mocked(repo.login)
      .mockResolvedValueOnce(
        Result.ok(
          AuthSession.create({
            id: "u-new",
            userId: "u-new",
            tenantId: "",
            tenantSlug: "",
            role: "STAFF",
            onboardingRequired: true,
            fullName: "Pengurus Baru",
            email: "baru@masjid.id",
            accessToken: "jwt-new",
          }),
        ),
      )
      .mockResolvedValueOnce(
        Result.ok(
          AuthSession.create({
            id: "u-sa",
            userId: "u-sa",
            tenantId: "",
            tenantSlug: "",
            role: "SUPER_ADMIN",
            isPlatformRole: true,
            onboardingRequired: false,
            fullName: "Super Admin",
            email: "sa@ltmnu.or.id",
            accessToken: "jwt-sa",
          }),
        ),
      );

    // Act
    const onboardingRes = await useCase.execute({
      identifier: "baru@masjid.id",
      password: "secret123",
    });
    const saRes = await useCase.execute({
      identifier: "superadmin",
      password: "secret123",
    });

    // Assert
    expect(onboardingRes.getValue().onboardingRequired).toBe(true);
    expect(saRes.getValue().role).toBe("SUPER_ADMIN");
    expect(saRes.getValue().tenantId).toBe("");
  });

  it("meneruskan kegagalan 401 dan 429 (dengan retryAfterSeconds)", async () => {
    // Arrange
    const repo = createMockAuthRepo();
    const useCase = new LoginUseCase(repo);
    vi.mocked(repo.login)
      .mockResolvedValueOnce(
        Result.fail(
          new ApiError("Email atau password salah", {
            code: "ERR_INVALID_CREDENTIALS",
            statusCode: 401,
          }),
        ),
      )
      .mockResolvedValueOnce(
        Result.fail(
          new ApiError("Terlalu banyak percobaan login", {
            code: "ERR_RATE_LIMITED",
            statusCode: 429,
            details: { retryAfterSeconds: 45 },
          }),
        ),
      );

    // Act
    const err401 = await useCase.execute({
      email: "wrong@masjid.id",
      password: "wrong",
    });
    const err429 = await useCase.execute({
      identifier: "wrong@masjid.id",
      password: "wrong",
    });

    // Assert
    expect(err401.isFailure).toBe(true);
    expect(err401.getError().statusCode).toBe(401);
    expect(err429.isFailure).toBe(true);
    expect(err429.getError().statusCode).toBe(429);
    expect(err429.getError().details).toEqual({ retryAfterSeconds: 45 });
  });
});
