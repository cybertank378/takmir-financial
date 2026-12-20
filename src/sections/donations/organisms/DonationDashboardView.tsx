"use client";

import {
  CalendarClock,
  HeartHandshake,
  ListChecks,
  Plus,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { CreatePledgeRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type {
  CampaignResponseDTO,
  DonationReceiptResponseDTO,
  DonationResponseDTO,
  PledgeResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import { useDonationApi } from "@/modules/donations/presentation/hooks/useDonationApi";
import { CampaignTableView } from "@/sections/donations/molecules/CampaignTableView";
import { CreatePledgeModal } from "@/sections/donations/molecules/CreatePledgeModal";
import { DonationReceiptModal } from "@/sections/donations/molecules/DonationReceiptModal";
import { DonationTableView } from "@/sections/donations/molecules/DonationTableView";
import { PledgeTableView } from "@/sections/donations/molecules/PledgeTableView";
import type { RbacRole } from "@/security/rbacConfig";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import {
  FeatureGate,
  hasFeatureAccess,
} from "@/shared-ui/components/FeatureGate";
import Pagination from "@/shared-ui/components/Pagination";
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface DonationDashboardViewProps {
  readonly role?: RbacRole;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
}

type DonationTab = "campaigns" | "history" | "pledges";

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
  {
    value: "pledges",
    label: "Ikrar Donasi Rutin",
    icon: <CalendarClock className="h-4 w-4" />,
  },
];

const PAGE_LIMIT = 15;

export function DonationDashboardView({
  role,
  planCode,
  subscriptionStatus,
}: DonationDashboardViewProps) {
  const {
    paginateCampaigns,
    paginateDonations,
    updateCampaignStatus,
    getDonationReceipt,
    paginatePledges,
    createPledge,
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

  const [pledges, setPledges] = useState<readonly PledgeResponseDTO[]>([]);
  const [pledgesTotal, setPledgesTotal] = useState(0);
  const [pledgesPage, setPledgesPage] = useState(1);
  const [pledgeModalOpen, setPledgeModalOpen] = useState(false);

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] =
    useState<DonationReceiptResponseDTO | null>(null);
  const [isLoadingReceipt, setIsLoadingReceipt] = useState(false);

  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const canManage = role === "OWNER" || role === "TREASURER";
  const canUsePledges = hasFeatureAccess(
    "recurring_pledges",
    planCode,
    subscriptionStatus,
  );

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

  const loadPledges = useCallback(async () => {
    try {
      const res = await paginatePledges({
        page: pledgesPage,
        limit: PAGE_LIMIT,
      });
      setPledges(res.items);
      setPledgesTotal(res.pagination?.total ?? res.items.length);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat daftar ikrar rutin.",
      );
    }
  }, [paginatePledges, pledgesPage]);

  useEffect(() => {
    if (activeTab === "campaigns") {
      void loadCampaigns();
    } else if (activeTab === "history") {
      void loadDonations();
    } else {
      void loadPledges();
      if (campaigns.length === 0) {
        void loadCampaigns();
      }
    }
  }, [activeTab, campaigns.length, loadCampaigns, loadDonations, loadPledges]);

  const handleOpenReceipt = async (donation: DonationResponseDTO) => {
    setReceiptModalOpen(true);
    setIsLoadingReceipt(true);
    setActiveReceipt(null);
    try {
      const receipt = await getDonationReceipt(donation.id);
      setActiveReceipt(receipt);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat kwitansi donasi.",
      );
      setReceiptModalOpen(false);
    } finally {
      setIsLoadingReceipt(false);
    }
  };

  const handleCreatePledge = async (dto: CreatePledgeRequestDTO) => {
    try {
      await createPledge(dto);
      showSuccessToast(`Ikrar donasi rutin untuk ${dto.donorName} tercatat.`);
      setPledgeModalOpen(false);
      await loadPledges();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal mencatat ikrar donasi.",
      );
    }
  };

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
            onClick={() => {
              if (activeTab === "campaigns") {
                void loadCampaigns();
              } else if (activeTab === "history") {
                void loadDonations();
              } else {
                void loadPledges();
              }
            }}
            disabled={isLoading}
            className="min-h-11 w-full sm:w-auto"
          >
            Muat Ulang
          </Button>
          {canManage && activeTab === "pledges" && canUsePledges ? (
            <Button
              type="button"
              variant="filled"
              color="primary"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setPledgeModalOpen(true)}
              className="min-h-11 w-full sm:w-auto"
            >
              Catat Ikrar Baru
            </Button>
          ) : null}
          {canManage && activeTab !== "pledges" ? (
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
        ) : activeTab === "history" ? (
          <>
            <DonationTableView
              items={donations}
              isLoading={isLoading}
              onOpenReceipt={(donation) => void handleOpenReceipt(donation)}
            />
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
        ) : (
          <div className="p-4">
            <FeatureGate
              feature="recurring_pledges"
              planCode={planCode}
              subscriptionStatus={subscriptionStatus}
            >
              <div className="-m-4">
                <PledgeTableView items={pledges} isLoading={isLoading} />
                {pledgesTotal > 0 ? (
                  <div className="border-t border-[var(--color-border)] px-4 py-2">
                    <Pagination
                      currentPage={pledgesPage}
                      totalItems={pledgesTotal}
                      itemsPerPage={PAGE_LIMIT}
                      onPageChangeAction={setPledgesPage}
                    />
                  </div>
                ) : null}
              </div>
            </FeatureGate>
          </div>
        )}
      </Card>

      <DonationReceiptModal
        open={receiptModalOpen}
        receipt={activeReceipt}
        isLoading={isLoadingReceipt}
        onClose={() => setReceiptModalOpen(false)}
      />

      <CreatePledgeModal
        open={pledgeModalOpen}
        campaigns={campaigns}
        isSubmitting={isLoading}
        onClose={() => setPledgeModalOpen(false)}
        onSubmit={handleCreatePledge}
      />
    </div>
  );
}
