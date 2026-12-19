import { describe, expect, it } from "vitest";
import {
  buildTakmirDigitalPublicProfileUrl,
  isMosqueQrEligible,
  LTMNU_TIER_BADGE_LABELS,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";

describe("ltmnuQrUtils (Triple-A)", () => {
  it("mengekstrak tier T1, T2, dan T3 dari kode LTMNU atau status verifikasi/publikasi", () => {
    // Arrange & Act
    const t1 = parseLtmnuRegistrationTier("LTMNU-MA-T1 36710100001");
    const t2 = parseLtmnuRegistrationTier("LTMNU-MA-T2 36710100001");
    const t3 = parseLtmnuRegistrationTier("LTMNU-MU-T3 36711200002");
    const fallbackT2 = parseLtmnuRegistrationTier(
      "LTMNU-CUSTOM-001",
      "TERVERIFIKASI",
      "DISETUJUI",
    );
    const fallbackT1 = parseLtmnuRegistrationTier(
      "LTMNU-CUSTOM-001",
      "DIAJUKAN",
      "DRAFT",
    );

    // Assert
    expect(t1).toBe("T1");
    expect(t2).toBe("T2");
    expect(t3).toBe("T3");
    expect(fallbackT2).toBe("T2");
    expect(fallbackT1).toBe("T1");
    expect(LTMNU_TIER_BADGE_LABELS.T2).toBe("T2 · Terpublikasi + QR LTMNU");
  });

  it("memvalidasi kelayakan QR hanya untuk TERVERIFIKASI dengan ltmnuCode valid (positif & negatif)", () => {
    // Assert Positif
    expect(isMosqueQrEligible("TERVERIFIKASI", "LTMNU-MA-T2 36710100001")).toBe(
      true,
    );
    expect(isMosqueQrEligible(" terverifikasi ", "LTMNU-MU-T1-001")).toBe(true);

    // Assert Negatif
    expect(isMosqueQrEligible("DRAFT", "LTMNU-MA-T2 36710100001")).toBe(false);
    expect(isMosqueQrEligible("DIAJUKAN", "LTMNU-MA-T2 36710100001")).toBe(
      false,
    );
    expect(isMosqueQrEligible("PERLU_REVISI", "LTMNU-MA-T2 36710100001")).toBe(
      false,
    );
    expect(isMosqueQrEligible("TERVERIFIKASI", "-")).toBe(false);
    expect(isMosqueQrEligible("TERVERIFIKASI", "")).toBe(false);
    expect(isMosqueQrEligible(null, null)).toBe(false);
  });

  it("membentuk URL profil publik TakmirDigital dengan fallback dan backendProvidedUrl", () => {
    // Arrange & Act
    const explicitUrl = buildTakmirDigitalPublicProfileUrl(
      "LTMNU-MA-T2 36710100001",
      "https://custom.takmirdigital.id/profil/LTMNU-1",
    );
    const encodedUrl = buildTakmirDigitalPublicProfileUrl(
      "LTMNU-MA-T2 36710100001",
    );
    const invalidUrl = buildTakmirDigitalPublicProfileUrl("-");

    // Assert
    expect(explicitUrl).toBe("https://custom.takmirdigital.id/profil/LTMNU-1");
    expect(encodedUrl).toContain("/profil/LTMNU-MA-T2%2036710100001");
    expect(invalidUrl).toBeNull();
  });
});
