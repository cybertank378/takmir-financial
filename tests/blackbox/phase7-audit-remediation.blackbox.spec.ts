// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PengawasDashboardView } from "@/sections/dashboard/organisms/PengawasDashboardView";
import { StaffDashboardView } from "@/sections/dashboard/organisms/StaffDashboardView";
import { AdoptionStatsView } from "@/sections/platform/organisms/AdoptionStatsView";
import { MonitoringView } from "@/sections/platform/organisms/MonitoringView";
import * as AuthContextModule from "@/security/AuthContext";

const pushMock = vi.fn();
const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("@/shared-ui/components/Toast", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
}));

const getAdoptionStatsMock = vi.fn();
vi.mock("@/modules/mosques/presentation/hooks/useMosqueApi", () => ({
  useMosqueApi: () => ({
    getAdoptionStats: getAdoptionStatsMock,
    isLoading: false,
  }),
}));

const getFundSummaryMock = vi.fn();
vi.mock("@/modules/funds/presentation/hooks/useFundsApi", () => ({
  useFundsApi: () => ({
    getSummary: getFundSummaryMock,
    isLoading: false,
  }),
}));

const paginateJournalsMock = vi.fn();
const listFiscalPeriodsMock = vi.fn();
vi.mock("@/modules/journals/presentation/hooks/useJournalApi", () => ({
  useJournalApi: () => ({
    paginate: paginateJournalsMock,
    listFiscalPeriods: listFiscalPeriodsMock,
    isLoading: false,
  }),
}));

describe("Blackbox Fase 7 — Audit Remediation (Triple-A)", () => {
  beforeEach(() => {
    pushMock.mockReset();
    redirectMock.mockClear();
    getAdoptionStatsMock.mockReset();
    getFundSummaryMock.mockReset();
    paginateJournalsMock.mockReset();
    listFiscalPeriodsMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("1. /dashboard/adoption merender data adopsi untuk ADMIN_LTMNU dan menolak TENANT_ROLES", async () => {
    // Arrange
    getAdoptionStatsMock.mockResolvedValue({
      totalTenants: 12,
      activeTenants: 9,
      pendingTenants: 3,
      subscribedTenants: 6,
      publicTransparencyCount: 8,
      overallAdoptionPercent: 75,
      overallTransparencyPercent: 67,
      districts: [
        {
          district: "Karang Tengah",
          totalTenants: 7,
          activeTenants: 6,
          pendingTenants: 1,
          subscribedTenants: 4,
          publicTransparencyCount: 5,
          adoptionPercent: 86,
          transparencyPercent: 71,
        },
      ],
    });

    // Act (UI render)
    render(React.createElement(AdoptionStatsView));

    // Assert
    await waitFor(() => {
      expect(screen.getByText("Statistik Adopsi Wilayah")).toBeTruthy();
      expect(screen.getByText("Karang Tengah")).toBeTruthy();
      expect(screen.getByText(/Adopsi 75%/i)).toBeTruthy();
      expect(screen.getByText("67%")).toBeTruthy();
    });

    // Negative: TENANT_ROLES redirected away from /dashboard/adoption
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "owner-1",
      tenantId: "01950000-0000-7000-8000-000000000001",
      role: "OWNER",
      accessToken: "jwt-owner",
    });
    const { default: DashboardAdoptionPage } = await import(
      "@/app/(protected)/dashboard/adoption/page"
    );
    const pageEl = DashboardAdoptionPage();
    // Extract inner server component inside Suspense
    const innerChild = (
      pageEl as unknown as {
        props: { children: { type: () => Promise<unknown> } };
      }
    ).props.children;

    await expect(innerChild.type()).rejects.toThrow("NEXT_REDIRECT:/dashboard");
  });

  it("2. StaffDashboardView memakai tautan Layar TV dinamis /public/<slug>/tv dan data real API", async () => {
    // Arrange
    paginateJournalsMock.mockResolvedValue({
      items: [
        {
          id: "j-draft-1",
          entryNumber: "DRF-2026-01",
          transactionDate: "2026-12-18",
          description: "Draft Infaq Subuh Real API",
          sourceType: "INCOME",
          status: "DRAFT",
          totalAmount: 450_000,
          formattedTotalAmount: "Rp 450.000",
          lines: [],
        },
      ],
    });

    // Act
    render(
      React.createElement(StaffDashboardView, {
        tenantSlug: "masjid-agung-al-ikhlas",
      }),
    );

    // Assert real draft rendered
    await waitFor(() => {
      expect(screen.getByText("Draft Infaq Subuh Real API")).toBeTruthy();
    });

    // Act: click Layar TV & Buat Catatan Harian
    fireEvent.click(screen.getByRole("button", { name: /Layar TV/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Buat Catatan Harian/i }),
    );

    // Assert valid dynamic TV URL (never /public/tv) & draft mode URL
    expect(pushMock).toHaveBeenCalledWith("/masjid-agung-al-ikhlas/tv");
    expect(pushMock).toHaveBeenCalledWith(
      "/dashboard/journals/create?mode=draft",
    );
  });

  it("3. PengawasDashboardView & MonitoringView merender data real API tanpa angka statis hardcoded", async () => {
    // Arrange
    getFundSummaryMock.mockResolvedValue({
      totalBalance: 98_500_000,
      unrestrictedBalance: 40_000_000,
      restrictedBalance: 58_500_000,
      fundsCount: 3,
    });
    paginateJournalsMock.mockResolvedValue({
      items: [
        {
          id: "j-post-1",
          entryNumber: "JRN-2026-09",
          transactionDate: "2026-12-18",
          description: "Infaq Jumat Terverifikasi",
          sourceType: "INCOME",
          status: "POSTED",
          receiptDocumentId: "doc-receipt-01",
          totalAmount: 5_000_000,
          formattedTotalAmount: "Rp 5.000.000",
          lines: [],
        },
      ],
    });
    listFiscalPeriodsMock.mockResolvedValue([
      {
        id: "per-1",
        year: 2026,
        month: 11,
        status: "CLOSED",
        closedAt: "2026-12-01T00:00:00.000Z",
        closedBy: "owner-1",
        notes: "Audit November selesai",
      },
    ]);

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            overallStatus: "healthy",
            checkedAt: "2026-12-18T12:00:00.000Z",
            services: [
              {
                name: "API Gateway Live",
                port: ":2000",
                status: "healthy",
                uptime: "99.99%",
                latencyMs: 9,
              },
            ],
          },
        }),
      })),
    );

    // Act
    render(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(PengawasDashboardView),
        React.createElement(MonitoringView),
      ),
    );

    // Assert real data rendered (not hardcoded 174.000.000)
    await waitFor(() => {
      expect(screen.getByText(/98\.500\.000/)).toBeTruthy();
      expect(screen.getByText("Infaq Jumat Terverifikasi")).toBeTruthy();
      expect(screen.getByText("November 2026")).toBeTruthy();
      expect(screen.getByText("API Gateway Live")).toBeTruthy();
      expect(screen.getAllByText("9 ms").length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/174\.000\.000/)).toBeNull();
  });
});
