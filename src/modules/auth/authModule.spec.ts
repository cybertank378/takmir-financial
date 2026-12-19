import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as forgotPasswordRoute } from "@/app/api/auth/forgot-password/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { POST as refreshTokenRoute } from "@/app/api/auth/refresh-token/route";
import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as resetPasswordRoute } from "@/app/api/auth/reset-password/route";
import { POST as verifyEmailRoute } from "@/app/api/auth/verify-email/route";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { runWithContext } from "@/libs/requestContext";
import { ForgotPasswordUseCase } from "./application/usecases/ForgotPasswordUseCase";
import { LoginUseCase } from "./application/usecases/LoginUseCase";
import { LogoutUseCase } from "./application/usecases/LogoutUseCase";
import { RefreshTokenUseCase } from "./application/usecases/RefreshTokenUseCase";
import { RegisterTenantUseCase } from "./application/usecases/RegisterTenantUseCase";
import { ResetPasswordUseCase } from "./application/usecases/ResetPasswordUseCase";
import { VerifyEmailUseCase } from "./application/usecases/VerifyEmailUseCase";
import { AuthSession } from "./domain/entities/AuthSession";
import type { IAuthRepository } from "./domain/interfaces/IAuthRepository";
import { AuthMapper } from "./domain/mappers/AuthMapper";
import { AuthController } from "./infrastructure/http/AuthController";
import { AuthRepository } from "./infrastructure/repo/AuthRepository";
import { useAuthApi } from "./presentation/hooks/useAuthApi";

function makeSession(
  overrides: Partial<Parameters<typeof AuthSession.create>[0]> = {},
) {
  return AuthSession.create({
    id: "u-1",
    userId: "u-1",
    tenantId: "t-1",
    tenantSlug: "al-ikhlas",
    role: "OWNER",
    fullName: "H. Ahmad",
    email: "ahmad@masjid.id",
    accessToken: "access-tok",
    refreshToken: "refresh-tok",
    expiresAt: 1999999999,
    ...overrides,
  });
}

function createMockRepo(): IAuthRepository {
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

describe("Auth Module Full Suite (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("executes RefreshToken, Logout, VerifyEmail, ForgotPassword, and ResetPassword UseCases", async () => {
    // Arrange
    const repo = createMockRepo();
    const session = makeSession();
    vi.mocked(repo.refreshToken).mockResolvedValue(Result.ok(session));
    vi.mocked(repo.logout).mockResolvedValue(Result.ok(undefined));
    vi.mocked(repo.verifyEmail).mockResolvedValue(
      Result.ok({ message: "Verified" }),
    );
    vi.mocked(repo.forgotPassword).mockResolvedValue(
      Result.ok({ message: "Sent" }),
    );
    vi.mocked(repo.resetPassword).mockResolvedValue(
      Result.ok({ message: "Reset" }),
    );

    // Act & Assert: RefreshTokenUseCase (negative & positive)
    const refreshUC = new RefreshTokenUseCase(repo);
    const emptyRefresh = await refreshUC.execute({ refreshToken: " " });
    expect(emptyRefresh.isFailure).toBe(true);
    expect(emptyRefresh.getError().statusCode).toBe(401);

    const okRefresh = await refreshUC.execute({ refreshToken: "rt-1" });
    expect(okRefresh.isSuccess).toBe(true);

    // Act & Assert: Logout, VerifyEmail, ForgotPassword, ResetPassword
    expect(
      (await new LogoutUseCase(repo).execute({ accessToken: "at" })).isSuccess,
    ).toBe(true);
    expect(
      (
        await new VerifyEmailUseCase(repo).execute({ token: " tok " })
      ).getValue().message,
    ).toBe("Verified");
    expect(
      (
        await new ForgotPasswordUseCase(repo).execute({
          email: " User@Masjid.ID ",
        })
      ).getValue().message,
    ).toBe("Sent");
    expect(
      (
        await new ResetPasswordUseCase(repo).execute({
          token: " tok ",
          newPassword: "newpassword123",
        })
      ).getValue().message,
    ).toBe("Reset");
  });

  it("maps AuthMapper across snake_case, camelCase, nested user, and cookie payloads", () => {
    // Arrange & Act
    const fromNested = AuthMapper.toDomain(
      {
        user: {
          id: "u-nested",
          tenant_id: "t-nested",
          tenant_slug: "nurul",
          role: "TREASURER",
          full_name: "Budi",
          email: "budi@masjid.id",
        },
        access_token: "at-1",
      },
      "fallback",
    );
    const minimal = AuthMapper.toDomain({});
    const publicDto = AuthMapper.toPublicResponse(fromNested);
    const cookieJson = AuthMapper.toCookiePayload(makeSession());

    // Assert
    expect(fromNested.userId).toBe("u-nested");
    expect(fromNested.tenantSlug).toBe("nurul");
    expect(minimal.role).toBe("STAFF");
    expect(publicDto.user.fullName).toBe("Budi");
    expect(publicDto.expiresAt).toBeUndefined();
    expect(JSON.parse(cookieJson).refreshToken).toBe("refresh-tok");
  });

  it("calls Golang API Gateway in AuthRepository with positive and negative responses", async () => {
    // Arrange
    const repo = new AuthRepository("http://127.0.0.1:2000/");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    // 1. Login success
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            user_id: "u1",
            tenant_id: "t1",
            tenant_slug: "al-ikhlas",
            role: "OWNER",
            full_name: "Ahmad",
            email: "a@m.id",
            access_token: "at",
            refresh_token: "rt",
          },
        }),
        { status: 200 },
      ),
    );
    const loginRes = await runWithContext(
      { requestId: "req-1", tenantSlug: "al-ikhlas" },
      () => repo.login({ email: "a@m.id", password: "secret" }),
    );
    expect(loginRes.isSuccess).toBe(true);

    // 2. Register tenant success (raw payload without data envelope)
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ userId: "u2", accessToken: "at2" }), {
        status: 201,
      }),
    );
    const regRes = await repo.registerTenant({
      mosqueName: "Masjid",
      tenantSlug: "masjid-1",
      fullName: "Ketua",
      email: "k@m.id",
      password: "password123",
      phone: "0812345678",
    });
    expect(regRes.isSuccess).toBe(true);

    // 3. Refresh, Logout, VerifyEmail, ForgotPassword, ResetPassword success
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ data: { userId: "u1", accessToken: "at3" } }),
        { status: 200 },
      ),
    );
    expect((await repo.refreshToken({ refreshToken: "rt" })).isSuccess).toBe(
      true,
    );

    fetchSpy.mockResolvedValueOnce(new Response("", { status: 200 }));
    expect(
      (await repo.logout({ accessToken: "at", refreshToken: "rt" })).isSuccess,
    ).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: {} }), { status: 200 }),
    );
    expect(
      (await repo.verifyEmail({ token: "t" })).getValue().message,
    ).toContain("berhasil");

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: {} }), { status: 200 }),
    );
    expect(
      (await repo.forgotPassword({ email: "a@m.id" })).getValue().message,
    ).toContain("Tautan");

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: {} }), { status: 200 }),
    );
    expect(
      (await repo.resetPassword({ token: "t", newPassword: "p" })).getValue()
        .message,
    ).toContain("diperbarui");

    // 4. Negative: Upstream HTTP 401 & non-JSON 500 & network error 502
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ message: "Salah", error: { code: "ERR_BAD" } }),
        { status: 401 },
      ),
    );
    expect(
      (await repo.login({ email: "a@m.id", password: "x" })).getError()
        .statusCode,
    ).toBe(401);

    fetchSpy.mockResolvedValueOnce(
      new Response("Plain error", { status: 500, statusText: "Server Error" }),
    );
    expect(
      (
        await repo.registerTenant({
          mosqueName: "M",
          tenantSlug: "m-1",
          fullName: "A",
          email: "a@m.id",
          password: "password123",
        })
      ).getError().statusCode,
    ).toBe(500);

    fetchSpy.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const netErr = await repo.logout({});
    expect(netErr.isFailure).toBe(true);
    expect(netErr.getError().statusCode).toBe(502);

    // 5. Negative: failure branches for refreshToken, verifyEmail, forgotPassword, resetPassword
    for (const fn of [
      () => repo.refreshToken({ refreshToken: "rt" }),
      () => repo.verifyEmail({ token: "t" }),
      () => repo.forgotPassword({ email: "a@m.id" }),
      () => repo.resetPassword({ token: "t", newPassword: "p" }),
    ]) {
      fetchSpy.mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Fail" }), { status: 400 }),
      );
      expect((await fn()).isFailure).toBe(true);
    }
  });

  it("handles AuthController cookie lifecycle and error responses", async () => {
    // Arrange
    const repo = createMockRepo();
    const session = makeSession();
    vi.mocked(repo.login).mockResolvedValue(Result.ok(session));
    vi.mocked(repo.registerTenant).mockResolvedValue(Result.ok(session));
    vi.mocked(repo.refreshToken).mockResolvedValue(Result.ok(session));
    vi.mocked(repo.logout).mockResolvedValue(Result.ok(undefined));
    vi.mocked(repo.verifyEmail).mockResolvedValue(Result.ok({ message: "OK" }));
    vi.mocked(repo.forgotPassword).mockResolvedValue(
      Result.ok({ message: "OK" }),
    );
    vi.mocked(repo.resetPassword).mockResolvedValue(
      Result.ok({ message: "OK" }),
    );

    const controller = new AuthController({
      loginUseCase: new LoginUseCase(repo),
      registerTenantUseCase: new RegisterTenantUseCase(repo),
      refreshTokenUseCase: new RefreshTokenUseCase(repo),
      logoutUseCase: new LogoutUseCase(repo),
      verifyEmailUseCase: new VerifyEmailUseCase(repo),
      forgotPasswordUseCase: new ForgotPasswordUseCase(repo),
      resetPasswordUseCase: new ResetPasswordUseCase(repo),
    });

    // Act & Assert: Login valid sets takmir_session cookie
    const loginRes = await controller.login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "a@m.id", password: "password123" }),
      }),
    );
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get("set-cookie")).toContain("takmir_session=");

    // Negative: Login invalid JSON & repo failure
    const badLoginRes = await controller.login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        body: "{bad",
      }),
    );
    expect(badLoginRes.status).toBe(400);

    vi.mocked(repo.login).mockResolvedValueOnce(
      Result.fail(new ApiError("Unauthorized", { statusCode: 401 })),
    );
    const failedLoginRes = await controller.login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "a@m.id", password: "password123" }),
      }),
    );
    expect(failedLoginRes.status).toBe(401);

    // Register valid & invalid
    const regRes = await controller.register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          mosqueName: "Masjid Agung",
          tenantSlug: "masjid-agung",
          fullName: "Ahmad",
          email: "a@m.id",
          password: "password123",
        }),
      }),
    );
    expect(regRes.status).toBe(201);

    const badRegRes = await controller.register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ tenantSlug: "BAD" }),
      }),
    );
    expect(badRegRes.status).toBe(400);

    vi.mocked(repo.registerTenant).mockResolvedValueOnce(
      Result.fail(new ApiError("Conflict", { statusCode: 409 })),
    );
    const failedRegRes = await controller.register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          mosqueName: "Masjid Agung",
          tenantSlug: "masjid-agung",
          fullName: "Ahmad",
          email: "a@m.id",
          password: "password123",
        }),
      }),
    );
    expect(failedRegRes.status).toBe(409);

    // RefreshToken with valid cookie, partial JSON cookie, non-matching cookie, vs missing cookie
    const cookieVal = encodeURIComponent(AuthMapper.toCookiePayload(session));
    const refreshOk = await controller.refreshToken(
      new Request("http://localhost/api/auth/refresh-token", {
        method: "POST",
        headers: { cookie: `other=1; takmir_session=${cookieVal}` },
      }),
    );
    expect(refreshOk.status).toBe(200);

    const partialJsonCookie = encodeURIComponent(
      JSON.stringify({ refreshToken: "rt-only" }),
    );
    const refreshPartial = await controller.refreshToken(
      new Request("http://localhost/api/auth/refresh-token", {
        method: "POST",
        headers: { cookie: `takmir_session=${partialJsonCookie}` },
      }),
    );
    expect(refreshPartial.status).toBe(200);

    const refreshOtherCookie = await controller.refreshToken(
      new Request("http://localhost/api/auth/refresh-token", {
        method: "POST",
        headers: { cookie: "other=1" },
      }),
    );
    expect(refreshOtherCookie.status).toBe(401);

    const refreshMalformedJson = await controller.refreshToken(
      new Request("http://localhost/api/auth/refresh-token", {
        method: "POST",
        headers: { cookie: "takmir_session={bad-json" },
      }),
    );
    expect(refreshMalformedJson.status).toBe(401);

    const refreshFail = await controller.refreshToken(
      new Request("http://localhost/api/auth/refresh-token", {
        method: "POST",
      }),
    );
    expect(refreshFail.status).toBe(401);
    expect(refreshFail.headers.get("set-cookie")).toContain("Max-Age=0");

    // Logout clears cookie
    const logoutRes = await controller.logout(
      new Request("http://localhost/api/auth/logout", {
        method: "POST",
        headers: { cookie: `takmir_session=${cookieVal}` },
      }),
    );
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");

    // VerifyEmail, ForgotPassword, ResetPassword (valid & invalid)
    expect(
      (
        await controller.verifyEmail(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({ email: "a@m.id", otp: "123456" }),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.verifyEmail(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({ email: "a@m.id", otp: "abc" }),
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await controller.forgotPassword(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({ email: "a@m.id" }),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.forgotPassword(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({ email: "bad" }),
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await controller.resetPassword(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({
              email: "a@m.id",
              otp: "123456",
              newPassword: "password123",
              confirmPassword: "password123",
            }),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.resetPassword(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({ token: "", newPassword: "1" }),
          }),
        )
      ).status,
    ).toBe(400);
  });

  it("exercises useAuthApi hook and BFF auth route handlers", async () => {
    // Arrange: Hook
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            success: true,
            message: "OK",
            data: { ok: true },
          }),
          { status: 200 },
        ),
    );
    const { result } = renderHook(() => useAuthApi());

    // Act & Assert: Hook positive
    await act(async () => {
      await result.current.login({ email: "a@m.id", password: "password123" });
      await result.current.register({
        mosqueName: "Masjid",
        tenantSlug: "masjid-1",
        fullName: "Ahmad",
        email: "a@m.id",
        password: "password123",
      });
      await result.current.refreshToken();
      await result.current.logout();
      await result.current.verifyEmail({ token: "t" });
      await result.current.forgotPassword({ email: "a@m.id" });
      await result.current.resetPassword({
        token: "t",
        newPassword: "password123",
      });
    });
    expect(fetchSpy).toHaveBeenCalledTimes(7);

    // Act & Assert: Hook negative error state
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: "Gagal",
          error: { code: "E" },
        }),
        { status: 400 },
      ),
    );
    await act(async () => {
      await expect(
        result.current.login({ email: "a@m.id", password: "wrong" }),
      ).rejects.toThrow(/Gagal/);
    });
    expect(result.current.error).toBe("Gagal");

    // Act & Assert: Route Handlers (_factory + route.ts)
    for (const routeHandler of [
      loginRoute,
      registerRoute,
      refreshTokenRoute,
      logoutRoute,
      verifyEmailRoute,
      forgotPasswordRoute,
      resetPasswordRoute,
    ]) {
      const res = await routeHandler(
        new Request("http://localhost/api/auth/test", {
          method: "POST",
          body: JSON.stringify({}),
        }),
      );
      expect(res.headers.get("x-request-id")).toBeTruthy();
    }
  });
});
