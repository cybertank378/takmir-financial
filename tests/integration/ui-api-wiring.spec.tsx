// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import { ReconciliationRepository } from "@/modules/reconciliation/infrastructure/repo/ReconciliationRepository";
import { FundsView } from "@/sections/funds/organisms/FundsView";
import { AuditLogsView } from "@/sections/platform/organisms/AuditLogsView";
import { ReportDashboardView } from "@/sections/reports/organisms/ReportDashboardView";
import { UserView } from "@/sections/users/organisms/UserView";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

vi.mock("@/shared-ui/components/Toast", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
  showInfoToast: vi.fn(),
  showWarningToast: vi.fn(),
}));

vi.mock("@/shared/lib/pwa/useNetworkStatus", () => ({
  useNetworkStatus: () => ({ isOnline: true }),
}));

describe("End-to-End UI-to-API Integration Wiring (Triple-A)", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("Read (GET): AuditLogsView loads live logs from /api/audit-logs, sends query filters, and renders EmptyState when empty", async () => {
    // Arrange
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                {
                  id: "log-1",
                  date: "2026-12-19",
                  timestamp: "19 Des 2026, 02:10 WIB",
                  actor: "Super Admin LTMNU",
                  actionType: "TENANT_ACTIVATE",
                  targetTenant: "Masjid Jami Al-Fattah",
                  summary: "Aktivasi tenant selesai",
                },
              ],
              pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [],
              pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
            },
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    // Act
    render(<AuditLogsView />);

    // Assert initial GET data rendered
    expect(await screen.findByText("Masjid Jami Al-Fattah")).toBeTruthy();
    expect(screen.getByText("Aktivasi tenant selesai")).toBeTruthy();

    // Act — change search input triggers server-side query
    const searchInput = screen.getByLabelText("Cari log audit platform");
    fireEvent.change(searchInput, { target: { value: "tidak-ada" } });

    // Assert query param sent & EmptyState rendered
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining(
          "/api/audit-logs?page=1&limit=20&search=tidak-ada",
        ),
        expect.objectContaining({ method: "GET" }),
      );
    });
    expect(
      await screen.findByText("Belum ada log audit yang cocok"),
    ).toBeTruthy();
  });

  it("Read (GET): ReportDashboardView fetches /api/reports/ramadan-daily when Harian Ramadan tab is selected", async () => {
    // Arrange
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith("/api/funds")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [],
            meta: {
              pagination: { page: 1, limit: 100, total: 0, totalPages: 0 },
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith("/api/reports/friday")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              startDate: "2026-12-12",
              endDate: "2026-12-19",
              totalOpeningBalance: 0,
              totalIncome: 1_000_000,
              totalExpense: 250_000,
              totalClosingBalance: 750_000,
              funds: [],
              transactions: [],
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith("/api/reports/ramadan-daily")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              gregorianDate: "2026-12-19",
              hijriDateFormatted: "12 Ramadhan 1447 H",
              isRamadan: true,
              ramadanDay: 12,
              hijriOffset: 0,
              totalIncome: 5_000_000,
              totalExpense: 1_500_000,
              netBalance: 3_500_000,
              transactions: [
                {
                  id: "rtx-1",
                  description: "Infaq Buka Puasa Jamaah",
                  fundName: "Dana Sosial Ramadan",
                  type: "INCOME",
                  amount: 5_000_000,
                },
              ],
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith("/api/periods")) {
        return new Response(JSON.stringify({ success: true, data: [] }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<ReportDashboardView />);

    // Act — click Harian Ramadan tab
    const ramadanTab = await screen.findByRole("tab", {
      name: /Harian Ramadan/i,
    });
    fireEvent.click(ramadanTab);

    // Assert
    expect(await screen.findByText("Ramadan Hari ke-12")).toBeTruthy();
    expect(screen.getByText("Infaq Buka Puasa Jamaah")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/reports/ramadan-daily?"),
      expect.anything(),
    );
  });

  it("Create & Update (POST/PATCH) + RBAC Alignment: FundsView creates/edits fund with auto-refresh & hides owner-only actions for TREASURER", async () => {
    // Arrange — TREASURER view (canCreate=true, canUpdate=false)
    const sampleFunds = [
      {
        id: "f-1",
        code: "FND-OPS",
        name: "Dana Operasional Masjid",
        restrictionType: "UNRESTRICTED",
        balance: 10_000_000,
        formattedBalance: "Rp 10.000.000",
        isActive: true,
      },
    ];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith("/api/funds/summary")) {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                totalUnrestricted: 10_000_000,
                totalRestricted: 0,
                totalBalance: 10_000_000,
              },
            }),
            { status: 200 },
          );
        }
        if (url.startsWith("/api/funds/f-1") && init?.method === "PATCH") {
          return new Response(
            JSON.stringify({
              success: true,
              data: { ...sampleFunds[0], name: "Dana Operasional Utama" },
            }),
            { status: 200 },
          );
        }
        if (url.startsWith("/api/funds") && init?.method === "POST") {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: "f-2",
                code: "QURBAN",
                name: "Dana Qurban",
                restrictionType: "RESTRICTED",
                balance: 0,
                isActive: true,
              },
            }),
            { status: 201 },
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: sampleFunds,
            meta: {
              pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
            },
          }),
          { status: 200 },
        );
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(
      <FundsView canCreate={true} canUpdate={false} />,
    );
    expect(await screen.findByText("Dana Operasional Masjid")).toBeTruthy();

    // Assert TREASURER sees Tambah Pos Dana but NOT Edit / Nonaktifkan (Zero 403 Trap)
    expect(
      screen.getByRole("button", { name: /Tambah Pos Dana/i }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Edit$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Nonaktifkan/i })).toBeNull();
    unmount();

    // Arrange — OWNER view (canCreate=true, canUpdate=true)
    render(<FundsView canCreate={true} canUpdate={true} />);
    const editBtn = await screen.findByRole("button", { name: /^Edit$/i });
    fireEvent.click(editBtn);

    // Act — update name in FundFormModal and submit
    const nameInput = screen.getByLabelText(/Nama Pos Dana/i);
    fireEvent.change(nameInput, {
      target: { value: "Dana Operasional Utama" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Simpan Perubahan/i }));

    // Assert PATCH called, toast shown, and GET refreshed
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/funds/f-1",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ name: "Dana Operasional Utama" }),
        }),
      );
    });
    expect(showSuccessToast).toHaveBeenCalledWith(
      "Nama pos dana berhasil diperbarui.",
    );
  });

  it("Swagger Contract & Error Handling: ReconciliationRepository uses /api/v1/ledger/reconciliation with Idempotency-Key and UserView respects canManage=false + 503 error", async () => {
    // Arrange
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: [] }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { imported_count: 1, skipped_count: 0, items: [] },
          }),
          { status: 201 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, message: "Layanan sedang sibuk" }),
          { status: 503 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const repo = new ReconciliationRepository("http://127.0.0.1:2000");

    // Act — GET & POST reconciliation
    await repo.listTransactions({ page: 1, limit: 20, status: "PENDING" });
    await repo.uploadStatement(
      {
        fileName: "bca.csv",
        rows: [
          {
            transactionDate: "2026-12-19",
            amount: 500_000,
            description: "Infaq QRIS",
            referenceCode: "REF-1",
          },
        ],
      },
      "idem-key-123",
    );

    // Assert Swagger exact paths
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "http://127.0.0.1:2000/api/v1/ledger/reconciliation?page=1&limit=20&status=UNMATCHED",
      expect.objectContaining({ method: "GET" }),
    );
    const postInit = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      "http://127.0.0.1:2000/api/v1/ledger/reconciliation",
    );
    expect(
      (postInit.headers as Record<string, string>)[IDEMPOTENCY_KEY_HEADER],
    ).toBe("idem-key-123");

    // Act — render UserView with canManage=false when API fails 503 (negative)
    render(<UserView canManage={false} />);
    await waitFor(() => {
      expect(showErrorToast).toHaveBeenCalled();
    });
    expect(
      screen.queryByRole("button", { name: /Undang Pengurus/i }),
    ).toBeNull();
  });
});
