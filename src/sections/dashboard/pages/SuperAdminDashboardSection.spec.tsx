import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { getSidebarMenu } from "@/security/sidebar/getSidebarMenu";
import { SuperAdminDashboard } from "./SuperAdminDashboardSection";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

const SAMPLE_MOSQUES: readonly MosqueResponseDTO[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440001",
    name: "Masjid Agung Al-Ikhlas",
    mosqueName: "Masjid Agung Al-Ikhlas",
    mosqueCode: "MSJ-001",
    mosqueType: "MASJID",
    slug: "al-ikhlas",
    customDomain: "keuangan.masjidalikhlas.or.id",
    customDomainStatus: "VERIFIED",
    customDomainVerifyToken: null,
    customDomainVerifiedAt: "2026-12-17T00:00:00Z",
    address: "Kota Tangerang",
    region: "Cipondoh, Kota Tangerang",
    latitude: -6.18,
    longitude: 106.67,
    timezone: "Asia/Jakarta",
    approvalThreshold: 1_000_000,
    publicTransparencyEnabled: true,
    planCode: "ENTERPRISE",
    subscriptionPlan: "ENTERPRISE",
    subscriptionStatus: "ACTIVE",
    activatedBy: "sa-1",
    syncedAt: "2026-12-17T17:50:58.698373Z",
    createdAt: "2026-12-17T17:50:58.698373Z",
    updatedAt: "2026-12-17T17:50:58.698373Z",
    monthlyTransactions: 482,
    status: "ACTIVE",
    version: 1,
  },
  {
    id: "4245c3ad-ec9d-4ce3-bf85-1181915cc62c",
    name: "Mushollah Birulwalidain",
    mosqueName: "Mushollah Birulwalidain",
    mosqueCode: "LTMNU-MU-T2 367112100300002",
    mosqueType: "MUSHOLLA",
    slug: "ltmnu-mu-t2-367112100300002",
    customDomain: null,
    customDomainStatus: "UNCONFIGURED",
    customDomainVerifyToken: null,
    customDomainVerifiedAt: null,
    address: "Jl. H. Djanim. No. 99",
    region: "Karang Timur, Karang Tengah",
    latitude: -6.228449,
    longitude: 106.722251,
    timezone: "Asia/Jakarta",
    approvalThreshold: 1_000_000,
    publicTransparencyEnabled: true,
    planCode: "FREE",
    subscriptionPlan: "FREE",
    subscriptionStatus: "INACTIVE",
    activatedBy: "60e36512-4518-415c-81b1-94466eaa8fbc",
    syncedAt: "2026-12-17T17:50:58.698373Z",
    createdAt: "2026-12-17T17:50:58.698373Z",
    updatedAt: "2026-12-17T17:50:58.698373Z",
    monthlyTransactions: 0,
    status: "PENDING",
    version: 1,
  },
];

describe("SuperAdminDashboard (Triple-A)", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("merender 4 kartu KPI, grafik tren 6 bulan, dan layanan microservices live dari API (positif)", async () => {
    // Arrange
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === "/api/monitoring/health") {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                services: [
                  {
                    id: "api-gateway",
                    name: "API Gateway",
                    status: "HEALTHY",
                    uptime: "Up 6 minutes",
                    latencyMs: 1,
                  },
                  {
                    id: "tenant-iam-service",
                    name: "Tenant & IAM Service",
                    status: "HEALTHY",
                    uptime: "Up 6 minutes",
                    latencyMs: 4,
                  },
                  {
                    id: "ledger-service",
                    name: "Ledger ISAK 35 Service",
                    status: "HEALTHY",
                    uptime: "Up 6 minutes",
                    latencyMs: 18,
                  },
                ],
              },
            }),
            { status: 200 },
          );
        }
        return new Response(JSON.stringify({ success: true, data: [] }), {
          status: 200,
        });
      }),
    );

    // Act
    render(
      createElement(SuperAdminDashboard, { initialMosques: SAMPLE_MOSQUES }),
    );

    // Assert — Baris 1 (4 KPI Platform non-finansial)
    expect(screen.getByText("Total Masjid Aktif")).toBeTruthy();
    expect(screen.getByText("Dari 2 total tenant")).toBeTruthy();
    expect(screen.getByText("Berlangganan Keuangan Aktif")).toBeTruthy();
    expect(screen.getByText("Transparansi Publik Aktif")).toBeTruthy();
    expect(screen.getAllByText("Menunggu Verifikasi").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Butuh Review")).toBeTruthy();

    // Assert — Baris 2 (Chart & Live Microservices dari API)
    expect(
      screen.getByText(
        "Pertumbuhan Tenant Masjid & Musholla (6 Bulan Terakhir)",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Kesehatan Layanan Microservices")).toBeTruthy();
    expect(await screen.findByText("API Gateway")).toBeTruthy();
    expect(screen.getByText("Tenant & IAM Service")).toBeTruthy();
    expect(screen.getByText("Ledger ISAK 35 Service")).toBeTruthy();
  });

  it("menampilkan Skeleton loading state saat isLoading bernilai true", () => {
    // Arrange & Act
    render(createElement(SuperAdminDashboard, { isLoading: true }));

    // Assert
    expect(screen.getByLabelText("Memuat dashboard")).toBeTruthy();
    expect(screen.queryByText("Total Masjid Aktif")).toBeNull();
  });

  it("memfilter tenant berdasarkan tab status dan pencarian (positif & negatif)", () => {
    // Arrange
    render(
      createElement(SuperAdminDashboard, { initialMosques: SAMPLE_MOSQUES }),
    );

    // Act — Filter tab "Menunggu Verifikasi"
    fireEvent.click(screen.getByRole("tab", { name: "Menunggu Verifikasi" }));

    // Assert — Hanya tenant PENDING yang muncul
    expect(screen.getByText("Mushollah Birulwalidain")).toBeTruthy();
    expect(screen.queryByText("Masjid Agung Al-Ikhlas")).toBeNull();

    // Act — Pencarian negatif (tidak ada hasil)
    const searchInput = screen.getByLabelText("Cari tenant masjid");
    fireEvent.change(searchInput, {
      target: { value: "masjid-tidak-ada-xyz" },
    });

    // Assert — EmptyState muncul
    expect(screen.getByText("Tenant masjid tidak ditemukan")).toBeTruthy();

    // Act — Reset Filter mengembalikan semua data
    fireEvent.click(screen.getByRole("button", { name: "Reset Filter" }));

    // Assert
    expect(screen.getByText("Masjid Agung Al-Ikhlas")).toBeTruthy();
  });

  it("membuka, membatalkan, dan mengonfirmasi Modal Suspend serta tombol Aktifkan & Sinkronkan Data Masjid", async () => {
    // Arrange
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: "OK",
          data: {
            syncedCount: 2,
            createdCount: 1,
            updatedCount: 1,
            syncedAt: "2026-12-18T00:00:00Z",
          },
        }),
        { status: 200 },
      ),
    );

    render(
      createElement(SuperAdminDashboard, { initialMosques: SAMPLE_MOSQUES }),
    );

    // Act — Klik tombol Sinkronkan Data Masjid
    fireEvent.click(
      screen.getByRole("button", { name: /Sinkronkan Data Masjid/i }),
    );
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/mosques/sync",
        expect.objectContaining({ method: "POST" }),
      );
    });

    // Act — Klik tombol Suspend pada baris pertama
    const firstSuspend = screen.getAllByRole("button", { name: "Suspend" })[0];
    expect(firstSuspend).toBeTruthy();
    if (firstSuspend) {
      fireEvent.click(firstSuspend);
    }

    // Assert — Modal konfirmasi terbuka
    expect(screen.getByText("Konfirmasi Penangguhan Tenant")).toBeTruthy();

    // Act — Klik Batal (kasus negatif)
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByText("Konfirmasi Penangguhan Tenant")).toBeNull();

    // Act — Buka lagi dan konfirmasi Suspend (kasus positif)
    const retrySuspend = screen.getAllByRole("button", { name: "Suspend" })[0];
    if (retrySuspend) {
      fireEvent.click(retrySuspend);
    }
    fireEvent.click(
      screen.getByRole("button", { name: "Ya, Tangguhkan Tenant" }),
    );

    // Assert — Modal tertutup dan tombol Aktifkan kini muncul untuk tenant tersuspend
    await waitFor(() => {
      expect(screen.queryByText("Konfirmasi Penangguhan Tenant")).toBeNull();
      expect(
        screen.getAllByRole("button", { name: /Aktifkan/i }).length,
      ).toBeGreaterThanOrEqual(2);
    });
  });

  it("menyediakan menu navigasi terpisah untuk SUPER_ADMIN dan ADMIN_LTMNU", () => {
    // Arrange & Act
    const superAdminLabels = getSidebarMenu("SUPER_ADMIN", false)
      .flatMap((g) => g.items)
      .map((item) => item.label);
    const adminLtmnuLabels = getSidebarMenu("ADMIN_LTMNU", false)
      .flatMap((g) => g.items)
      .map((item) => item.label);

    // Assert
    expect(superAdminLabels).toEqual([
      "Dashboard Platform",
      "Manajemen Masjid & Musholla",
      "Langganan & Billing",
      "Monitoring Sistem",
      "Audit Log Global",
    ]);
    expect(adminLtmnuLabels).toEqual([
      "Dashboard LTMNU",
      "Direktori Masjid & Musholla",
      "Verifikasi Tenant",
      "Statistik Adopsi Wilayah",
    ]);
  });
});
