// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DonationDashboardView } from "@/sections/donations/organisms/DonationDashboardView";

const mockPaginateCampaigns = vi.fn().mockResolvedValue({
  items: [],
  pagination: { total: 0, page: 1, limit: 15, totalPages: 1 },
});
const mockPaginateDonations = vi.fn().mockResolvedValue({
  items: [],
  pagination: { total: 0, page: 1, limit: 15, totalPages: 1 },
});
const mockPaginatePledges = vi.fn().mockResolvedValue({
  items: [],
  pagination: { total: 0, page: 1, limit: 15, totalPages: 1 },
});

vi.mock("@/modules/donations/presentation/hooks/useDonationApi", () => ({
  useDonationApi: () => ({
    paginateCampaigns: mockPaginateCampaigns,
    paginateDonations: mockPaginateDonations,
    updateCampaignStatus: vi.fn(),
    getDonationReceipt: vi.fn(),
    paginatePledges: mockPaginatePledges,
    createPledge: vi.fn(),
    isLoading: false,
  }),
}));

describe("DonationDashboardView — FeatureGate Ikrar Donasi Rutin (Triple-A)", () => {
  const ownerRoleProps = { role: "OWNER" as const };

  it("mengunci tab Ikrar Donasi Rutin dengan UpgradePromptCard pada paket FREE", async () => {
    // Arrange & Act
    render(
      <DonationDashboardView
        {...ownerRoleProps}
        planCode="FREE"
        subscriptionStatus="ACTIVE"
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: /Ikrar Donasi Rutin/i }));

    // Assert
    await waitFor(() => {
      expect(screen.getByText("Ikrar & Donasi Rutin")).toBeTruthy();
      expect(
        screen.getByRole("button", { name: /Upgrade ke PRO/i }),
      ).toBeTruthy();
    });
    expect(
      screen.queryByRole("button", { name: /Catat Ikrar Baru/i }),
    ).toBeNull();
  });

  it("membuka penuh tab Ikrar Donasi Rutin dan tombol Catat Ikrar Baru pada paket PRO & ENTERPRISE", async () => {
    // Arrange & Act — PRO
    const { rerender } = render(
      <DonationDashboardView
        {...ownerRoleProps}
        planCode="PRO"
        subscriptionStatus="ACTIVE"
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: /Ikrar Donasi Rutin/i }));

    // Assert — PRO
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Catat Ikrar Baru/i }),
      ).toBeTruthy();
    });
    expect(
      screen.queryByRole("button", { name: /Upgrade ke PRO/i }),
    ).toBeNull();

    // Act — ENTERPRISE
    rerender(
      <DonationDashboardView
        {...ownerRoleProps}
        planCode="ENTERPRISE"
        subscriptionStatus="ACTIVE"
      />,
    );

    // Assert — ENTERPRISE
    expect(
      screen.getByRole("button", { name: /Catat Ikrar Baru/i }),
    ).toBeTruthy();
  });
});
