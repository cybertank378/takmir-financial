import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  FeatureGate,
  hasFeatureAccess,
} from "@/shared-ui/components/FeatureGate";
import { TrialBanner } from "@/shared-ui/components/TrialBanner";

describe("FeatureGate & TrialBanner (Triple-A)", () => {
  it("hasFeatureAccess memvalidasi tier paket FREE/PRO/ENTERPRISE dan status langganan (positif & negatif)", () => {
    // Arrange & Act & Assert — Positif
    expect(hasFeatureAccess("custom_domain", "PRO", "ACTIVE")).toBe(true);
    expect(hasFeatureAccess("custom_domain", "ENTERPRISE", "TRIAL")).toBe(true);
    expect(hasFeatureAccess("bank_reconciliation", "PRO", "ACTIVE")).toBe(true);
    expect(hasFeatureAccess("unlimited_users", "ENTERPRISE", "ACTIVE")).toBe(
      true,
    );

    // Arrange & Act & Assert — Negatif
    expect(hasFeatureAccess("custom_domain", "FREE", "ACTIVE")).toBe(false);
    expect(hasFeatureAccess("custom_domain", "PRO", "INACTIVE")).toBe(false);
    expect(hasFeatureAccess("unlimited_users", "PRO", "ACTIVE")).toBe(false);
    expect(hasFeatureAccess("bank_reconciliation", null, null)).toBe(false);
  });

  it("FeatureGate merender children saat paket memenuhi syarat dan UpgradePromptCard saat terkunci", () => {
    // Arrange
    const onUpgrade = vi.fn();

    // Act — Positif (PRO + ACTIVE)
    const { unmount } = render(
      <FeatureGate
        feature="custom_domain"
        planCode="PRO"
        subscriptionStatus="ACTIVE"
      >
        <div>Form Custom Domain Aktif</div>
      </FeatureGate>,
    );

    // Assert — Positif
    expect(screen.getByText("Form Custom Domain Aktif")).toBeTruthy();
    unmount();

    // Act — Negatif (FREE + ACTIVE)
    const { unmount: unmountLocked } = render(
      <FeatureGate
        feature="custom_domain"
        planCode="FREE"
        subscriptionStatus="ACTIVE"
        onUpgradeClick={onUpgrade}
      >
        <div>Form Custom Domain Aktif</div>
      </FeatureGate>,
    );

    // Assert — Negatif
    expect(screen.queryByText("Form Custom Domain Aktif")).toBeNull();
    expect(screen.getByText("Custom Domain Masjid")).toBeTruthy();
    expect(screen.getByText("Paket PRO+")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Upgrade ke PRO/i }));
    expect(onUpgrade).toHaveBeenCalledTimes(1);
    unmountLocked();

    // Act — Custom fallback & INACTIVE subscription
    const { unmount: unmountFallback } = render(
      <FeatureGate
        feature="custom_domain"
        planCode="PRO"
        subscriptionStatus="INACTIVE"
        fallback={<div>Custom Fallback Terkunci</div>}
      >
        <div>Hidden</div>
      </FeatureGate>,
    );
    expect(screen.getByText("Custom Fallback Terkunci")).toBeTruthy();
    unmountFallback();

    const { unmount: unmountInactive } = render(
      <FeatureGate
        feature="custom_domain"
        planCode="PRO"
        subscriptionStatus="INACTIVE"
      >
        <div>Hidden</div>
      </FeatureGate>,
    );
    expect(screen.getByText(/Saat ini: PRO \(Nonaktif\)/i)).toBeTruthy();
    unmountInactive();
  });

  it("TrialBanner hanya tampil untuk TENANT_ROLES saat trial/kedaluwarsa dan TIDAK PERNAH tampil untuk SUPER_ADMIN atau ADMIN_LTMNU", () => {
    // Arrange
    const onUpgrade = vi.fn();

    // Act — Negatif: SUPER_ADMIN & ADMIN_LTMNU tidak pernah melihat banner
    for (const platformRole of ["SUPER_ADMIN", "ADMIN_LTMNU"] as const) {
      const { container, unmount } = render(
        <TrialBanner
          role={platformRole}
          planCode="PRO"
          subscriptionStatus="TRIAL"
          trialDaysRemaining={3}
          onUpgradeClick={onUpgrade}
        />,
      );
      expect(container.firstChild).toBeNull();
      unmount();
    }

    // Act — Negatif: OWNER dengan langganan ACTIVE tanpa trial hampir habis
    const ownerRole = "OWNER";
    const { container: activeContainer, unmount: unmountActive } = render(
      <TrialBanner
        role={ownerRole}
        planCode="PRO"
        subscriptionStatus="ACTIVE"
        trialDaysRemaining={null}
      />,
    );
    expect(activeContainer.firstChild).toBeNull();
    unmountActive();

    // Act — Positif: OWNER dengan sisa trial 5 hari
    const { unmount: unmountTrial } = render(
      <TrialBanner
        role={ownerRole}
        planCode="PRO"
        subscriptionStatus="TRIAL"
        trialDaysRemaining={5}
        onUpgradeClick={onUpgrade}
      />,
    );

    // Assert — Positif
    expect(screen.getByText(/tersisa 5 hari lagi/i)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Aktifkan Langganan/i }),
    );
    expect(onUpgrade).toHaveBeenCalledTimes(1);
    unmountTrial();

    // Act — Positif: Status EXPIRED & TRIAL tanpa jumlah hari
    const { unmount: unmountExpired } = render(
      <TrialBanner role={ownerRole} subscriptionStatus="EXPIRED" />,
    );
    expect(screen.getByText(/Perlu Perpanjangan/i)).toBeTruthy();
    unmountExpired();

    const { unmount: unmountGenericTrial } = render(
      <TrialBanner role={ownerRole} subscriptionStatus="TRIAL" />,
    );
    expect(screen.getByText(/sedang dalam masa percobaan/i)).toBeTruthy();
    unmountGenericTrial();
  });
});
