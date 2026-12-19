// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { TakmirDigitalIdentityCard } from "@/sections/mosques/molecules/TakmirDigitalIdentityCard";

vi.mock("@/modules/mosques/presentation/utils/styledQrGenerator", () => ({
  generateStyledLtmnuQrDataUrl: vi.fn(
    async () => "data:image/png;base64,MOCK_QR_DATA",
  ),
}));

const MOCK_MOSQUE: MosqueResponseDTO = {
  id: "01950000-0000-7000-8000-000000000001",
  name: "Masjid Agung Al-Ikhlas (Demo)",
  mosqueName: "Masjid Agung Al-Ikhlas (Demo)",
  popularName: "Masjid Agung Al-Ikhlas",
  mosqueCode: "LTMNU-MA-T2 36710100001",
  ltmnuCode: "LTMNU-MA-T2 36710100001",
  mosqueType: "MASJID",
  slug: "demo-al-ikhlas",
  customDomain: null,
  customDomainStatus: "UNCONFIGURED",
  customDomainVerifyToken: null,
  customDomainVerifiedAt: null,
  address: "Jl. Raya Merdeka No. 12, Sukasari, 15111",
  fullAddress: "Jl. Raya Merdeka No. 12, Sukasari, 15111",
  postalCode: "15111",
  region: "Sukasari, Tangerang",
  districtName: "Tangerang",
  subDistrictName: "Sukasari",
  simasRegistered: true,
  simasNumber: "01.4.13.02.0001",
  foundedYear: 1998,
  typology: "Masjid Agung",
  capacity: 1500,
  keNuanIdentity: "Aswaja An-Nahdliyah",
  verificationStatus: "TERVERIFIKASI",
  publicationStatus: "DISETUJUI",
  verifiedAt: "2026-06-15T10:00:00Z",
  ltmnuTier: "T2",
  qrEligible: true,
  completionPercentage: 95,
  phone: "021-5551234",
  email: "dkm@alikhlas.or.id",
  googleMapsUrl: "https://maps.google.com/?q=-6.178,106.631",
  latitude: -6.178,
  longitude: 106.631,
  timezone: "Asia/Jakarta",
  approvalThreshold: 2500000,
  publicTransparencyEnabled: true,
  status: "ACTIVE",
  planCode: "PRO",
  subscriptionPlan: "PRO",
  subscriptionStatus: "ACTIVE",
  monthlyTransactions: 120,
  activatedBy: null,
  syncedAt: "2026-12-18T10:00:00Z",
  version: 1,
  createdAt: "2026-12-18T10:00:00Z",
  updatedAt: "2026-12-18T10:00:00Z",
};

describe("TakmirDigitalIdentityCard (Triple-A)", () => {
  it("merender LtmnuTierBadge, menghindari duplikasi kode pos, menampilkan panel QR Resmi dan membuka Modal Kartu QR", async () => {
    // Arrange
    const onRefreshMaster = vi.fn();

    // Act
    render(
      <TakmirDigitalIdentityCard
        mosque={MOCK_MOSQUE}
        isSyncing={false}
        onRefreshMaster={onRefreshMaster}
      />,
    );

    // Assert
    expect(screen.getByText("Masjid Agung Al-Ikhlas (Demo)")).toBeTruthy();
    expect(screen.getByText("T2 · Terpublikasi + QR LTMNU")).toBeTruthy();
    expect(screen.getByText("01.4.13.02.0001")).toBeTruthy();
    expect(screen.getByText("Sukasari, Tangerang")).toBeTruthy();
    expect(screen.getByText("95%")).toBeTruthy();

    // Tidak menduplikasi kode pos 15111 jika fullAddress sudah mengandung 15111
    expect(
      screen.getByText("Jl. Raya Merdeka No. 12, Sukasari, 15111"),
    ).toBeTruthy();
    expect(screen.queryByText(/\(15111\)/)).toBeNull();

    // Panel QR Resmi muncul & gambar QR dimuat
    await waitFor(() => {
      expect(
        screen.getByAltText("QR Registrasi LTMNU LTMNU-MA-T2 36710100001"),
      ).toBeTruthy();
    });

    // Klik Lihat Kartu QR membuka MosqueOfficialQrModal
    fireEvent.click(screen.getByRole("button", { name: /Lihat Kartu QR/i }));
    expect(
      screen.getByText("Kartu QR Code Registrasi Resmi LTMNU"),
    ).toBeTruthy();
    expect(screen.getByText("SCAN DI SINI")).toBeTruthy();

    // Sinkronisasi master tetap bekerja
    fireEvent.click(
      screen.getByRole("button", { name: /Sinkronkan dari TakmirDigital/i }),
    );
    expect(onRefreshMaster).toHaveBeenCalledTimes(1);
  });

  it("menolak menampilkan QR & Unduh PDF saat status BELUM_TERVERIFIKASI (kasus negatif) serta menonaktifkan sync saat loading", () => {
    // Arrange
    const unverifiedMosque: MosqueResponseDTO = {
      ...MOCK_MOSQUE,
      simasRegistered: false,
      simasNumber: null,
      verificationStatus: "DIAJUKAN",
      qrEligible: false,
      completionPercentage: 40,
    };

    // Act
    render(
      <TakmirDigitalIdentityCard
        mosque={unverifiedMosque}
        isSyncing={true}
        onRefreshMaster={vi.fn()}
      />,
    );

    // Assert
    expect(screen.getByText("Belum Terdaftar")).toBeTruthy();
    expect(
      screen.getByText(/QR Code & Sticker Registrasi LTMNU belum diterbitkan/i),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Unduh PDF/i })).toBeNull();
    expect(screen.queryByAltText(/QR Registrasi LTMNU/i)).toBeNull();

    const syncButton = screen.getAllByRole("button")[0] as HTMLButtonElement;
    expect(syncButton.disabled).toBe(true);
  });
});
