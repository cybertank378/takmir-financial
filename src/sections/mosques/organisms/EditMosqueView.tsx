"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  SubscriptionUpgradeRequestDTO,
  UpdateMosqueProfileRequestDTO,
} from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { CustomDomainCard } from "@/sections/mosques/molecules/CustomDomainCard";
import { MosqueFormView } from "@/sections/mosques/molecules/MosqueFormView";
import { SubscriptionUpgradeCard } from "@/sections/mosques/molecules/SubscriptionUpgradeCard";
import { TakmirDigitalIdentityCard } from "@/sections/mosques/molecules/TakmirDigitalIdentityCard";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

type ProfileWorkspaceTab = "governance" | "identity" | "domain_plan";

const PROFILE_TABS: readonly TabItem<ProfileWorkspaceTab>[] = [
  { value: "governance", label: "Tata Kelola & Keuangan" },
  { value: "identity", label: "Data Induk & QR LTMNU" },
  { value: "domain_plan", label: "Domain & Paket SaaS" },
];

export interface EditMosqueViewProps {
  readonly canEditGovernance?: boolean;
}

export function EditMosqueView({
  canEditGovernance = true,
}: EditMosqueViewProps) {
  const {
    getMyProfile,
    refreshMaster,
    updateMyProfile,
    setCustomDomain,
    verifyCustomDomain,
    removeCustomDomain,
    requestSubscriptionUpgrade,
    isLoading,
  } = useMosqueApi();
  const [profile, setProfile] = useState<MosqueResponseDTO | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSyncingMaster, setIsSyncingMaster] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileWorkspaceTab>("governance");

  const loadProfile = useCallback(async () => {
    setIsInitializing(true);
    try {
      const data = await getMyProfile();
      setProfile(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal memuat profil masjid.";
      showErrorToast(message);
    } finally {
      setIsInitializing(false);
    }
  }, [getMyProfile]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (payload: UpdateMosqueProfileRequestDTO) => {
    try {
      const updated = await updateMyProfile(payload);
      setProfile(updated);
      showSuccessToast("Profil masjid berhasil diperbarui.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memperbarui profil masjid.";
      showErrorToast(message);
    }
  };

  if (isInitializing) {
    return (
      <Card>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>
    );
  }

  if (!profile) {
    return (
      <EmptyState
        title="Profil Masjid Belum Tersedia"
        description="Tidak dapat memuat data profil masjid saat ini. Silakan muat ulang."
        action={
          <Button type="button" variant="primary" onClick={loadProfile}>
            Muat Ulang
          </Button>
        }
      />
    );
  }

  const handleSaveCustomDomain = async (domain: string) => {
    try {
      const setup = await setCustomDomain({ customDomain: domain });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              customDomain: setup.customDomain,
              customDomainStatus: setup.customDomainStatus,
              customDomainVerifyToken: setup.customDomainVerifyToken,
              customDomainVerifiedAt: setup.customDomainVerifiedAt,
            }
          : prev,
      );
      showSuccessToast(
        "Custom domain tersimpan. Silakan tambahkan record CNAME & TXT pada DNS Anda.",
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menyimpan custom domain.";
      showErrorToast(message);
    }
  };

  const handleVerifyCustomDomain = async () => {
    try {
      const verified = await verifyCustomDomain();
      setProfile(verified);
      showSuccessToast("Custom domain berhasil diverifikasi.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Verifikasi DNS belum berhasil. Periksa propagasi DNS Anda.";
      showErrorToast(message);
    }
  };

  const handleRemoveCustomDomain = async () => {
    try {
      const removed = await removeCustomDomain();
      setProfile(removed);
      showSuccessToast("Custom domain berhasil dihapus.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menghapus custom domain.";
      showErrorToast(message);
    }
  };

  const handleRequestUpgrade = async (dto: SubscriptionUpgradeRequestDTO) => {
    try {
      const res = await requestSubscriptionUpgrade(dto);
      showSuccessToast(res.message);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengirim pengajuan upgrade langganan.";
      showErrorToast(message);
    }
  };

  const handleRefreshMaster = async () => {
    setIsSyncingMaster(true);
    try {
      const refreshed = await refreshMaster();
      setProfile(refreshed);
      showSuccessToast(
        "Data induk masjid berhasil disinkronkan dari TakmirDigital.",
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menyinkronkan profil induk dari TakmirDigital.";
      showErrorToast(message);
    } finally {
      setIsSyncingMaster(false);
    }
  };

  return (
    <div className="space-y-4">
      <TakmirDigitalIdentityCard
        mosque={profile}
        mode="header"
        isSyncing={isSyncingMaster}
        canSync={canEditGovernance}
        onRefreshMaster={handleRefreshMaster}
      />

      <Tabs
        items={PROFILE_TABS}
        value={activeTab}
        onChange={setActiveTab}
        variant="soft"
        maxVisibleTabs={3}
      />

      {activeTab === "governance" ? (
        <Card>
          <MosqueFormView
            initialData={profile}
            isLoading={isLoading}
            canEditGovernance={canEditGovernance}
            onSubmit={handleSubmit}
          />
        </Card>
      ) : null}

      {activeTab === "identity" ? (
        <TakmirDigitalIdentityCard
          mosque={profile}
          mode="details"
          isSyncing={isSyncingMaster}
          canSync={canEditGovernance}
          onRefreshMaster={handleRefreshMaster}
        />
      ) : null}

      {activeTab === "domain_plan" ? (
        <div className="space-y-4">
          <SubscriptionUpgradeCard
            currentPlan={profile.planCode}
            subscriptionStatus={profile.subscriptionStatus}
            canRequestUpgrade={canEditGovernance}
            isSubmitting={isLoading}
            onRequestUpgrade={handleRequestUpgrade}
          />

          <CustomDomainCard
            mosque={profile}
            compact
            isLoading={isLoading}
            canManage={canEditGovernance}
            onSaveDomain={handleSaveCustomDomain}
            onVerifyDomain={handleVerifyCustomDomain}
            onRemoveDomain={handleRemoveCustomDomain}
          />
        </div>
      ) : null}
    </div>
  );
}
