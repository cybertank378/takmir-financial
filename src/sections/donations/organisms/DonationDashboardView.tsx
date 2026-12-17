"use client";

import { HeartHandshake, ListChecks, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type {
  CampaignResponseDTO,
  DonationResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import { useDonationApi } from "@/modules/donations/presentation/hooks/useDonationApi";
import { CampaignTableView } from "@/sections/donations/molecules/CampaignTableView";
import { DonationTableView } from "@/sections/donations/molecules/DonationTableView";
import type { RbacRole } from "@/security/rbacConfig";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import Pagination from "@/shared-ui/components/Pagination";
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface DonationDashboardViewProps {
  readonly role?: RbacRole;
}

type DonationTab = "campaigns" | "history";

const TAB_ITEMS: readonly TabItem<DonationTab>[] = [
  {
    value: "campaigns",
    label: "Kampanye Donasi",
    icon: <HeartHandshake className="h-4 w-4" />,
  },
  {
    value: "history",
    label: "Riwayat Donasi Masuk",
    icon: <ListChecks className="h-4 w-4" />,
  },
];

const PAGE_LIMIT = 15;

export function DonationDashboardView({ role }: DonationDashboardViewProps) {
  const {
    paginateCampaigns,
    paginateDonations,
    updateCampaignStatus,
    isLoading,
  } = useDonationApi();

  const [activeTab, setActiveTab] = useState<DonationTab>("campaigns");
  const [campaigns, setCampaigns] = useState<readonly CampaignResponseDTO[]>(
    [],
  );
  const [campaignsTotal, setCampaignsTotal] = useState(0);
  const [campaignsPage, setCampaignsPage] = useState(1);

  const [donations, setDonations] = useState<readonly DonationResponseDTO[]>(
    [],
  );
  const [donationsTotal, setDonationsTotal] = useState(0);
  const [donationsPage, setDonationsPage] = useState(1);

  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const canManage =
    role === "OWNER" || role === "TREASURER" || role === "SUPER_ADMIN";

  const loadCampaigns = useCallback(async () => {
    try {
      const res = await paginateCampaigns({
        page: campaignsPage,
        limit: PAGE_LIMIT,
      });
      setCampaigns(res.items);
      setCampaignsTotal(res.pagination?.total ?? res.items.length);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat kampanye donasi.",
      );
    }
  }, [campaignsPage, paginateCampaigns]);

  const loadDonations = useCallback(async () => {
    try {
      const res = await paginateDonations({
        page: donationsPage,
        limit: PAGE_LIMIT,
      });
      setDonations(res.items);
      setDonationsTotal(res.pagination?.total ?? res.items.length);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat riwayat donasi.",
      );
    }
  }, [donationsPage, paginateDonations]);

  useEffect(() => {
    if (activeTab === "campaigns") {
      void loadCampaigns();
    } else {
      void loadDonations();
    }
  }, [activeTab, loadCampaigns, loadDonations]);

  const handleUpdateStatus = async (
    campaign: CampaignResponseDTO,
    nextStatus: CampaignStatus,
  ) => {
    setUpdatingId(campaign.id);
    try {
      await updateCampaignStatus(campaign.id, { status: nextStatus });
      showSuccessToast(
        `Status kampanye "${campaign.title}" diperbarui menjadi ${nextStatus}.`,
      );
      await loadCampaigns();
    } catch (err) {
      showErrorToast(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status kampanye.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            Donasi &amp; Kampanye QRIS
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Kelola kampanye penggalangan dana ISAK 35 dan pantau donasi jamaah
            secara transparan.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() =>
              activeTab === "campaigns"
                ? void loadCampaigns()
                : void loadDonations()
            }
            disabled={isLoading}
            className="min-h-11 w-full sm:w-auto"
          >
            Muat Ulang
          </Button>
          {canManage ? (
            <Link
              href={`${PROTECTED_ROUTES.DONATIONS}/create`}
              className="w-full sm:w-auto"
            >
              <Button
                type="button"
                variant="filled"
                color="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                className="min-h-11 w-full sm:w-auto"
              >
                Buat Kampanye
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      <Tabs
        items={TAB_ITEMS}
        value={activeTab}
        onChange={setActiveTab}
        variant="soft"
        ariaLabel="Navigasi modul donasi"
        responsiveOverflow={false}
      />

      <Card className="overflow-hidden p-0">
        {activeTab === "campaigns" ? (
          <>
            <CampaignTableView
              items={campaigns}
              isLoading={isLoading}
              canManage={canManage}
              updatingId={updatingId}
              onUpdateStatus={(campaign, nextStatus) =>
                void handleUpdateStatus(campaign, nextStatus)
              }
            />
            {campaignsTotal > 0 ? (
              <div className="border-t border-[var(--color-border)] px-4 py-2">
                <Pagination
                  currentPage={campaignsPage}
                  totalItems={campaignsTotal}
                  itemsPerPage={PAGE_LIMIT}
                  onPageChangeAction={setCampaignsPage}
                />
              </div>
            ) : null}
          </>
        ) : (
          <>
            <DonationTableView items={donations} isLoading={isLoading} />
            {donationsTotal > 0 ? (
              <div className="border-t border-[var(--color-border)] px-4 py-2">
                <Pagination
                  currentPage={donationsPage}
                  totalItems={donationsTotal}
                  itemsPerPage={PAGE_LIMIT}
                  onPageChangeAction={setDonationsPage}
                />
              </div>
            ) : null}
          </>
        )}
      </Card>
    </div>
  );
}
