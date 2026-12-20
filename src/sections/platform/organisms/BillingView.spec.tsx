// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type {
  MosqueResponseDTO,
  SubscriptionUpgradeItemDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { BillingView } from "@/sections/platform/organisms/BillingView";

const mockPaginateAll = vi.fn();
const mockListSubscriptionUpgrades = vi.fn();
const mockReviewSubscriptionUpgrade = vi.fn();
const mockUpdateTenantSubscription = vi.fn();

vi.mock("@/modules/mosques/presentation/hooks/useMosqueApi", () => ({
  useMosqueApi: () => ({
    paginateAll: mockPaginateAll,
    listSubscriptionUpgrades: mockListSubscriptionUpgrades,
    reviewSubscriptionUpgrade: mockReviewSubscriptionUpgrade,
    updateTenantSubscription: mockUpdateTenantSubscription,
    isLoading: false,
  }),
}));

const BASE_TENANT: MosqueResponseDTO = {
  id: "01950000-0000-7000-8000-000000000001",
  name: "Masjid Al-Ikhlas",
  mosqueName: "Masjid Al-Ikhlas",
  mosqueCode: "LTMNU-1",
  mosqueType: "MASJID",
  slug: "al-ikhlas",
  customDomain: null,
  customDomainStatus: "UNCONFIGURED",
  customDomainVerifyToken: null,
  customDomainVerifiedAt: null,
  address: "Jl. Merdeka",
  region: "Tangerang",
  latitude: -6.18,
  longitude: 106.63,
  timezone: "Asia/Jakarta",
  approvalThreshold: 1000000,
  publicTransparencyEnabled: true,
  planCode: "FREE",
  subscriptionPlan: "FREE",
  subscriptionStatus: "ACTIVE",
  activatedBy: null,
  syncedAt: null,
  createdAt: null,
  updatedAt: null,
  monthlyTransactions: 10,
  status: "ACTIVE",
  version: 1,
};

const PENDING_UPGRADE: SubscriptionUpgradeItemDTO = {
  id: "01950000-0000-7000-8000-000000000099",
  tenantId: BASE_TENANT.id,
  mosqueName: "Masjid Al-Ikhlas",
  mosqueSlug: "al-ikhlas",
  currentPlan: "FREE",
  targetPlan: "PRO",
  status: "PENDING",
  notes: "Butuh rekonsiliasi CSV",
  requestedAt: "2026-12-19T10:00:00Z",
};

describe("BillingView — Review Antrean & Ubah Paket SUPER_ADMIN (Triple-A)", () => {
  it("menyetujui antrean upgrade FREE -> PRO dan mengubah paket langsung ke ENTERPRISE", async () => {
    // Arrange
    mockPaginateAll
      .mockResolvedValueOnce({
        items: [BASE_TENANT],
        pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        items: [{ ...BASE_TENANT, planCode: "PRO", subscriptionPlan: "PRO" }],
        pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
      })
      .mockResolvedValueOnce({
        items: [
          {
            ...BASE_TENANT,
            planCode: "ENTERPRISE",
            subscriptionPlan: "ENTERPRISE",
          },
        ],
        pagination: { total: 1, page: 1, limit: 100, totalPages: 1 },
      });

    mockListSubscriptionUpgrades
      .mockResolvedValueOnce([PENDING_UPGRADE])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    mockReviewSubscriptionUpgrade.mockResolvedValueOnce({
      ...PENDING_UPGRADE,
      status: "APPROVED",
    });
    mockUpdateTenantSubscription.mockResolvedValueOnce({
      ...BASE_TENANT,
      planCode: "ENTERPRISE",
    });

    // Act — Render & Setujui Upgrade
    render(<BillingView />);

    await waitFor(() => {
      expect(screen.getByText("Butuh rekonsiliasi CSV")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Setujui Upgrade/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /Ya, Setujui Upgrade/i }),
    );

    // Assert — Review dipanggil & daftar diperbarui
    await waitFor(() => {
      expect(mockReviewSubscriptionUpgrade).toHaveBeenCalledWith(
        PENDING_UPGRADE.id,
        { action: "APPROVE", reason: undefined },
      );
    });

    // Act — Ubah Paket langsung ke ENTERPRISE
    fireEvent.click(screen.getByRole("button", { name: /Ubah Paket/i }));
    fireEvent.change(screen.getByLabelText("Paket Langganan SaaS"), {
      target: { value: "ENTERPRISE" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Simpan Perubahan Paket/i }),
    );

    // Assert — updateTenantSubscription dipanggil
    await waitFor(() => {
      expect(mockUpdateTenantSubscription).toHaveBeenCalledWith(
        BASE_TENANT.id,
        {
          planCode: "ENTERPRISE",
          subscriptionStatus: "ACTIVE",
        },
      );
    });
  });
});
