// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { TakmirDigitalIdentityCard } from "@/sections/mosques/molecules/TakmirDigitalIdentityCard";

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
  address: "Jl. Raya Merdeka No. 12, Sukasari",
  fullAddress: "Jl. Raya Merdeka No. 12, Sukasari",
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
  it("merender data induk TakmirDigital secara lengkap dan memicu sinkronisasi master", () => {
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
    expect(screen.getByText("LTMNU-MA-T2 36710100001")).toBeTruthy();
    expect(screen.getByText("01.4.13.02.0001")).toBeTruthy();
    expect(screen.getByText("Sukasari, Tangerang")).toBeTruthy();
    expect(screen.getByText("Masjid Agung")).toBeTruthy();
    expect(screen.getByText("95%")).toBeTruthy();

    const syncButton = screen.getByRole("button", {
      name: /Sinkronkan dari TakmirDigital/i,
    });
    fireEvent.click(syncButton);
    expect(onRefreshMaster).toHaveBeenCalledTimes(1);
  });

  it("menampilkan fallback Belum Terdaftar saat nomor SIMAS kosong dan menonaktifkan tombol saat sinkronisasi berjalan", () => {
    // Arrange
    const unverifiedSimas: MosqueResponseDTO = {
      ...MOCK_MOSQUE,
      simasRegistered: false,
      simasNumber: null,
      completionPercentage: 40,
    };

    // Act
    render(
      <TakmirDigitalIdentityCard
        mosque={unverifiedSimas}
        isSyncing={true}
        onRefreshMaster={vi.fn()}
      />,
    );

    // Assert
    expect(screen.getByText("Belum Terdaftar")).toBeTruthy();
    const syncButton = screen.getAllByRole("button")[0] as HTMLButtonElement;
    expect(syncButton.disabled).toBe(true);
  });
});
