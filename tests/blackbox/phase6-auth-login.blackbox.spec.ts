import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/ApiError";
import { AuthRepository } from "@/modules/auth/infrastructure/repo/AuthRepository";
import {
  LoginView,
  resolvePostLoginTarget,
} from "@/sections/auth/organisms/LoginView";
import { parseSessionCookie } from "@/security/AuthContext";
import * as NetworkStatusModule from "@/shared/lib/pwa/useNetworkStatus";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const loginMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
  useSearchParams: () => currentSearchParams,
}));

vi.mock("@/modules/auth/presentation/hooks/useAuthApi", () => ({
  useAuthApi: () => ({
    login: loginMock,
    getTenantContext: vi.fn().mockResolvedValue(null),
    isLoading: false,
    error: null,
  }),
}));

function makeRawJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256" })).toString(
    "base64url",
  );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.sig`;
}

describe("Blackbox Fase 6 — Split-Screen Auth Login, Enrichment, Dual-Cookie & Smart Redirect (Triple-A)", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    loginMock.mockReset();
    currentSearchParams = new URLSearchParams();
    vi.spyOn(NetworkStatusModule, "useNetworkStatus").mockReturnValue({
      isOnline: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. merender Split-Screen LoginView, TenantContextBadge (masjid & terpadu), dan banner session_expired", () => {
    // Arrange
    currentSearchParams = new URLSearchParams("reason=session_expired");

    // Act — Workspace Masjid
    const { unmount } = render(
      createElement(LoginView, {
        initialTenantIdentity: {
          slug: "al-ikhlas",
          mosqueName: "Masjid Jami Al-Ikhlas",
          mosqueType: "MASJID",
          region: "Cipondoh, Kota Tangerang",
          address: "Jl. Masjid No. 1",
          publicTransparencyEnabled: true,
        },
      }),
    );

    // Assert
    expect(
      screen.getByText(/Workspace Masjid\/Musholla: Masjid Jami Al-Ikhlas/i),
    ).toBeTruthy();
    expect(
      screen.getByText(/Sesi Anda telah berakhir, silakan masuk kembali/i),
    ).toBeTruthy();
    expect(screen.getByText(/Akuntansi Double-Entry ISAK 35/i)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Masuk ke Dashboard/i }),
    ).toBeTruthy();
    unmount();

    // Act — Portal Terpadu (root domain)
    const { unmount: unmountRoot } = render(
      createElement(LoginView, { initialTenantIdentity: null }),
    );
    expect(
      screen.getByText(/Portal Masuk Terpadu — Pengurus DKM & Admin Platform/i),
    ).toBeTruthy();
    unmountRoot();
  });

  it("2. menangani error 429 dengan countdown Retry-After dan memblokir submit saat offline", async () => {
    // Arrange — 429 Rate Limit
    loginMock.mockRejectedValueOnce(
      new ApiError("Terlalu banyak percobaan login", {
        code: "ERR_RATE_LIMITED",
        statusCode: 429,
        details: { retryAfterSeconds: 30 },
      }),
    );

    const { unmount } = render(
      createElement(LoginView, { initialTenantIdentity: null }),
    );

    // Act
    fireEvent.change(screen.getByLabelText(/Username atau Email/i), {
      target: { value: "bendahara@masjid.id" },
    });
    fireEvent.change(screen.getByPlaceholderText("Masukkan kata sandi"), {
      target: { value: "secret123" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Masuk ke Dashboard/i }),
    );

    // Assert — countdown tampil & tombol nonaktif
    await waitFor(() => {
      expect(screen.getByText(/Terlalu banyak percobaan masuk/i)).toBeTruthy();
      expect(
        (
          screen.getByRole("button", {
            name: /Tunggu 30 detik/i,
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(true);
    });
    unmount();

    // Arrange — Offline mode
    vi.spyOn(NetworkStatusModule, "useNetworkStatus").mockReturnValue({
      isOnline: false,
    });
    const { unmount: unmountOffline } = render(
      createElement(LoginView, { initialTenantIdentity: null }),
    );

    // Assert — Offline banner & submit disabled
    expect(screen.getByText(/Koneksi internet terputus/i)).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: /Masuk ke Dashboard/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    unmountOffline();
  });

  it("3. menerapkan Smart Redirect pasca-login untuk onboardingRequired, SUPER_ADMIN, dan TENANT_ROLES", async () => {
    // Pure redirect matrix assertions
    expect(
      resolvePostLoginTarget({
        role: "STAFF",
        onboardingRequired: true,
        tenantSlug: "",
      }),
    ).toEqual({
      target:
        "https://takmirdigital.ltmnukotatangerang.com/register?mode=activate",
      isExternal: true,
    });

    expect(
      resolvePostLoginTarget(
        { role: "SUPER_ADMIN", onboardingRequired: false, tenantSlug: "" },
        "/dashboard/journals",
      ),
    ).toEqual({ target: "/dashboard", isExternal: false });

    expect(
      resolvePostLoginTarget(
        {
          role: "TREASURER",
          onboardingRequired: false,
          tenantSlug: "al-ikhlas",
        },
        "/dashboard/journals",
        "takmirdigital.ltmnukotatangerang.com",
        "ltmnukotatangerang.com",
      ),
    ).toEqual({
      target: "https://al-ikhlas.ltmnukotatangerang.com/dashboard/journals",
      isExternal: true,
    });

    // Live form submit for onboardingRequired
    loginMock.mockResolvedValueOnce({
      user: {
        userId: "u-1",
        tenantId: "",
        tenantSlug: "",
        role: "STAFF",
        platformRole: "PENGURUS_MASJID",
        isPlatformRole: false,
        onboardingRequired: true,
        mosqueName: null,
        mosqueType: null,
        tenantStatus: null,
        planCode: null,
        subscriptionStatus: null,
        fullName: "Pengurus Baru",
        email: "baru@masjid.id",
      },
    });

    const originalLocation = window.location;
    const assignMock = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, assign: assignMock },
    });

    try {
      const { unmount } = render(
        createElement(LoginView, { initialTenantIdentity: null }),
      );
      fireEvent.change(screen.getByLabelText(/Username atau Email/i), {
        target: { value: "baru@masjid.id" },
      });
      fireEvent.change(screen.getByPlaceholderText("Masukkan kata sandi"), {
        target: { value: "secret123" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /Masuk ke Dashboard/i }),
      );

      await waitFor(() => {
        expect(assignMock).toHaveBeenCalledWith(
          "https://takmirdigital.ltmnukotatangerang.com/register?mode=activate",
        );
      });
      unmount();
    } finally {
      Object.defineProperty(window, "location", {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it("4. menggabungkan dual-cookie (takmir_session + takmir_ctx) dan memperkaya login dari /api/v1/tenants/session", async () => {
    // Arrange — Dual-cookie merge: raw JWT has PENGURUS_MASJID, takmir_ctx has effectiveRole TREASURER
    const rawJwt = makeRawJwt({
      sub: "u-dkm-1",
      role: "PENGURUS_MASJID",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const ctxCookie = JSON.stringify({
      userId: "u-dkm-1",
      effectiveRole: "TREASURER",
      platformRole: "PENGURUS_MASJID",
      tenantId: "t-1",
      tenantSlug: "al-ikhlas",
      planCode: "PRO",
      subscriptionStatus: "ACTIVE",
      tenantStatus: "ACTIVE",
    });

    // Act
    const merged = parseSessionCookie(rawJwt, ctxCookie);

    // Assert
    expect(merged).not.toBeNull();
    expect(merged?.role).toBe("TREASURER");
    expect(merged?.platformRole).toBe("PENGURUS_MASJID");
    expect(merged?.tenantSlug).toBe("al-ikhlas");
    expect(merged?.planCode).toBe("PRO");

    // Arrange — AuthRepository.login enrichment + 429 Retry-After
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            data: {
              id: "u-dkm-1",
              name: "Bendahara DKM",
              email: "bendahara@masjid.id",
              role: "PENGURUS_MASJID",
            },
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Set-Cookie": `takmir_session=${rawJwt}; HttpOnly; Path=/`,
            },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              user_id: "u-dkm-1",
              effective_role: "TREASURER",
              platform_role: "PENGURUS_MASJID",
              onboarding_required: false,
              tenant: {
                tenant_id: "t-1",
                slug: "al-ikhlas",
                mosque_name: "Masjid Al-Ikhlas",
                status: "ACTIVE",
                plan_code: "PRO",
                subscription_status: "ACTIVE",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Too Many Requests" }), {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "42",
          },
        }),
      );

    const repo = new AuthRepository("http://127.0.0.1:2000");

    // Act
    const loginRes = await repo.login({
      identifier: "bendahara_dkm",
      password: "secret123",
    });
    const rateLimitedRes = await repo.login({
      identifier: "bendahara_dkm",
      password: "wrong",
    });

    // Assert
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(loginRes.isSuccess).toBe(true);
    expect(loginRes.getValue().role).toBe("TREASURER");
    expect(loginRes.getValue().mosqueName).toBe("Masjid Al-Ikhlas");
    expect(loginRes.getValue().planCode).toBe("PRO");
    expect(rateLimitedRes.isFailure).toBe(true);
    expect(rateLimitedRes.getError().statusCode).toBe(429);
    expect(rateLimitedRes.getError().details).toEqual({
      retryAfterSeconds: 42,
    });
  });
});
