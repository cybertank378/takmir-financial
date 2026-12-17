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

describe("LoginUseCase", () => {
  it("normalizes email and returns AuthSession on success", async () => {
    const repo = createMockAuthRepo();
    const session = AuthSession.create({
      id: "user-1",
      userId: "user-1",
      tenantId: "tenant-1",
      tenantSlug: "al-ikhlas",
      role: "OWNER",
      fullName: "H. Ahmad",
      email: "ahmad@masjid.id",
      accessToken: "jwt-token",
    });

    vi.mocked(repo.login).mockResolvedValue(Result.ok(session));

    const useCase = new LoginUseCase(repo);
    const result = await useCase.execute({
      email: "  Ahmad@Masjid.ID ",
      password: "secret123",
    });

    expect(result.isSuccess).toBe(true);
    expect(result.getValue().userId).toBe("user-1");
    expect(repo.login).toHaveBeenCalledWith({
      email: "ahmad@masjid.id",
      password: "secret123",
    });
  });

  it("propagates failure Result when credentials are invalid", async () => {
    const repo = createMockAuthRepo();
    vi.mocked(repo.login).mockResolvedValue(
      Result.fail(
        new ApiError("Email atau password salah", {
          code: "ERR_INVALID_CREDENTIALS",
          statusCode: 401,
        }),
      ),
    );

    const useCase = new LoginUseCase(repo);
    const result = await useCase.execute({
      email: "wrong@masjid.id",
      password: "wrong",
    });

    expect(result.isFailure).toBe(true);
    expect(result.getError().statusCode).toBe(401);
  });
});
