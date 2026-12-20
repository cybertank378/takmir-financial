// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { EditMosqueView } from "@/sections/mosques/organisms/EditMosqueView";

const mockGetMyProfile = vi.fn();
const mockRefreshMaster = vi.fn();
const mockUpdateMyProfile = vi.fn();
const mockSetCustomDomain = vi.fn();
const mockVerifyCustomDomain = vi.fn();
const mockRemoveCustomDomain = vi.fn();
const mockRequestSubscriptionUpgrade = vi.fn();
const mockListSubscriptionUpgrades = vi.fn().mockResolvedValue([]);

vi.mock("@/modules/mosques/presentation/hooks/useMosqueApi", () => ({
  useMosqueApi: () => ({
    getMyProfile: mockGetMyProfile,
    refreshMaster: mockRefreshMaster,
    updateMyProfile: mockUpdateMyProfile,
    setCustomDomain: mockSetCustomDomain,
    verifyCustomDomain: mockVerifyCustomDomain,
    removeCustomDomain: mockRemoveCustomDomain,
    requestSubscriptionUpgrade: mockRequestSubscriptionUpgrade,
    listSubscriptionUpgrades: mockListSubscriptionUpgrades,
    isLoading: false,
  }),
}));

vi.mock("@/modules/mosques/presentation/utils/styledQrGenerator", () => ({
  generateStyledLtmnuQrDataUrl: vi.fn(
    async () => "data:image/png;base64,MOCK_QR_DATA",
  ),
}));

const MOCK_PROFILE: MosqueResponseDTO = {
  id: "01950000-0000-7000-8000-000000000001",
  name: "Masjid Jami Raudhotussallam",
  mosqueName: "Masjid Jami Raudhotussallam",
  popularName: "Masjid Raudhotussallam",
  mosqueCode: "LTMNU-MA-T2 367105100100003",
  ltmnuCode: "LTMNU-MA-T2 367105100100003",
  mosqueType: "MASJID",
  slug: "raudhotussallam",
  customDomain: null,
  customDomainStatus: "UNCONFIGURED",
  customDomainVerifyToken: null,
  customDomainVerifiedAt: null,
  address: "Jl. KH Hasyim Ashari No. 8, Cipondoh, 15148",
  fullAddress: "Jl. KH Hasyim Ashari No. 8, Cipondoh, 15148",
  postalCode: "15148",
  region: "Cipondoh",
  districtName: "Cipondoh",
  subDistrictName: "Cipondoh",
  simasRegistered: true,
  simasNumber: "01.4.13.05.0003",
  foundedYear: 1995,
  typology: "Masjid Jami",
  capacity: 1200,
  keNuanIdentity: "Aswaja An-Nahdliyah",
  verificationStatus: "TERVERIFIKASI",
  publicationStatus: "DISETUJUI",
  verifiedAt: "2026-06-15T10:00:00Z",
  ltmnuTier: "T2",
  qrEligible: true,
  completionPercentage: 92,
  phone: "021-5559999",
  email: "dkm@raudhotussallam.or.id",
  googleMapsUrl: null,
  latitude: -6.19,
  longitude: 106.68,
  timezone: "Asia/Jakarta",
  approvalThreshold: 1500000,
  publicTransparencyEnabled: true,
  status: "ACTIVE",
  planCode: "FREE",
  subscriptionPlan: "FREE",
  subscriptionStatus: "ACTIVE",
  monthlyTransactions: 45,
  activatedBy: null,
  syncedAt: "2026-12-18T10:00:00Z",
  version: 1,
  createdAt: "2026-12-18T10:00:00Z",
  updatedAt: "2026-12-18T10:00:00Z",
};

describe("EditMosqueView — Compact Header + 3-Tab Workspace (Triple-A)", () => {
  it("merender Compact Header Strip dan memindahkan antar 3 tab tanpa duplikasi kode pos", async () => {
    // Arrange
    mockGetMyProfile.mockResolvedValue(MOCK_PROFILE);
    mockRequestSubscriptionUpgrade.mockResolvedValue({
      requestId: "req-1",
      targetPlan: "PRO",
      status: "REQUESTED",
      requestedAt: "2026-12-19T10:00:00Z",
      message: "Pengajuan upgrade ke PRO berhasil dikirim.",
    });

    // Act
    render(<EditMosqueView canEditGovernance={true} />);

    // Assert — Compact Header Strip selalu tampil & Tab default "Tata Kelola & Keuangan" aktif
    await waitFor(() => {
      expect(screen.getByText("Masjid Jami Raudhotussallam")).toBeTruthy();
    });
    expect(screen.getByText("LTMNU-MA-T2 367105100100003")).toBeTruthy();
    expect(
      screen.getByText("raudhotussallam.ltmnukotatangerang.com"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Sinkronkan/i })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Simpan Pengaturan/i }),
    ).toBeTruthy();

    // Act — Pindah ke Tab "Data Induk & QR LTMNU"
    fireEvent.click(
      screen.getByRole("tab", { name: /Data Induk & QR LTMNU/i }),
    );

    // Assert — Grid 4 kolom tampil tanpa duplikasi kode pos 15148
    expect(
      screen.getByText("Jl. KH Hasyim Ashari No. 8, Cipondoh, 15148"),
    ).toBeTruthy();
    expect(screen.queryByText(/\(15148\)/)).toBeNull();
    expect(screen.getByRole("button", { name: /Unduh PDF/i })).toBeTruthy();

    // Act — Pindah ke Tab "Domain & Paket SaaS" & buka Modal Upgrade
    fireEvent.click(screen.getByRole("tab", { name: /Domain & Paket SaaS/i }));
    expect(screen.getByText(/Paket Saat Ini:/i)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Bandingkan & Upgrade Paket/i }),
    );
    expect(screen.getByText(/Pilih Paket Upgrade TakmirAmanah/i)).toBeTruthy();

    // Act — Kirim Pengajuan Upgrade dari Modal
    fireEvent.click(
      screen.getByRole("button", { name: /Ajukan Upgrade ke PRO/i }),
    );
    await waitFor(() => {
      expect(mockRequestSubscriptionUpgrade).toHaveBeenCalledWith({
        targetPlan: "PRO",
        notes: undefined,
      });
    });
  });

  it("menampilkan EmptyState saat getMyProfile mengembalikan null (kasus negatif)", async () => {
    // Arrange
    mockGetMyProfile.mockResolvedValue(null);

    // Act
    render(<EditMosqueView />);

    // Assert
    await waitFor(() => {
      expect(screen.getByText("Profil Masjid Belum Tersedia")).toBeTruthy();
    });
  });
});
