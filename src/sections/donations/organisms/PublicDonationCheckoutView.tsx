"use client";

import { CheckCircle2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { CreateDonationCheckoutRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type {
  CampaignResponseDTO,
  DonationResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import { useDonationApi } from "@/modules/donations/presentation/hooks/useDonationApi";
import { CampaignProgressBar } from "@/sections/donations/atoms/CampaignProgressBar";
import { QrisCodeBox } from "@/sections/donations/atoms/QrisCodeBox";
import { DonationCheckoutFormView } from "@/sections/donations/molecules/DonationCheckoutFormView";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface PublicDonationCheckoutViewProps {
  readonly slug: string;
}

const POLL_INTERVAL_MS = 5000;

export function PublicDonationCheckoutView({
  slug,
}: PublicDonationCheckoutViewProps) {
  const {
    paginateCampaigns,
    createDonationCheckout,
    getDonationStatus,
    isLoading,
  } = useDonationApi();

  const [campaign, setCampaign] = useState<CampaignResponseDTO | null>(null);
  const [isLoadingCampaign, setIsLoadingCampaign] = useState(true);
  const [invoice, setInvoice] = useState<DonationResponseDTO | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCampaign = async () => {
      setIsLoadingCampaign(true);
      try {
        const res = await paginateCampaigns({
          search: slug,
          page: 1,
          limit: 20,
        });
        if (!active) return;
        const matched =
          res.items.find((item) => item.slug === slug) ?? res.items[0] ?? null;
        setCampaign(matched);
      } catch (err) {
        if (!active) return;
        showErrorToast(
          err instanceof Error
            ? err.message
            : "Gagal memuat informasi kampanye.",
        );
      } finally {
        if (active) setIsLoadingCampaign(false);
      }
    };
    void loadCampaign();
    return () => {
      active = false;
    };
  }, [paginateCampaigns, slug]);

  const checkStatus = useCallback(
    async (donationId: string, silent = false) => {
      if (!silent) setIsCheckingStatus(true);
      try {
        const latest = await getDonationStatus(donationId);
        setInvoice(latest);
        if (latest.status === "PAID") {
          showSuccessToast(
            "Jazakumullahu khairan! Pembayaran donasi Anda telah diterima.",
          );
        }
      } catch {
        // Silent retry during polling
      } finally {
        if (!silent) setIsCheckingStatus(false);
      }
    },
    [getDonationStatus],
  );

  useEffect(() => {
    if (!invoice || invoice.status !== "PENDING") return;

    const timer = setInterval(() => {
      void checkStatus(invoice.id, true);
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [checkStatus, invoice]);

  const handleCheckout = async (dto: CreateDonationCheckoutRequestDTO) => {
    try {
      const created = await createDonationCheckout(dto);
      setInvoice(created);
      showSuccessToast(
        "Invoice QRIS berhasil dibuat. Silakan selesaikan pembayaran.",
      );
    } catch (err) {
      showErrorToast(
        err instanceof Error
          ? err.message
          : "Gagal memproses pembayaran donasi.",
      );
    }
  };

  if (isLoadingCampaign) {
    return (
      <Card className="space-y-4 p-6">
        <Skeleton height={36} />
        <Skeleton height={80} />
        <Skeleton height={220} />
      </Card>
    );
  }

  if (!campaign) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Kampanye donasi tidak ditemukan"
          description="Tautan kampanye tidak valid atau program donasi telah ditutup."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Program Donasi Resmi Masjid
          </p>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            {campaign.title}
          </h1>
          {campaign.description ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              {campaign.description}
            </p>
          ) : null}
        </div>

        <CampaignProgressBar
          collectedAmount={campaign.collectedAmount}
          formattedCollectedAmount={campaign.formattedCollectedAmount}
          targetAmount={campaign.targetAmount}
          formattedTargetAmount={campaign.formattedTargetAmount}
          progressPercentage={campaign.progressPercentage}
        />
      </Card>

      {invoice ? (
        <div className="space-y-4">
          <QrisCodeBox
            qrString={invoice.qrString ?? campaign.qrisPayload}
            paymentUrl={invoice.paymentUrl}
            formattedAmount={invoice.formattedAmount}
            status={invoice.status}
            expiresAt={invoice.expiresAt}
            campaignTitle={campaign.title}
          />

          {invoice.status === "PAID" ? (
            <Card className="flex items-center gap-3 border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <p className="text-sm font-medium">
                Alhamdulillah, donasi sebesar{" "}
                <span className="font-mono font-bold tabular-nums">
                  {invoice.formattedAmount}
                </span>{" "}
                telah tercatat dalam kas masjid.
              </p>
            </Card>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                loading={isCheckingStatus}
                leftIcon={<RefreshCw className="h-4 w-4" />}
                onClick={() => void checkStatus(invoice.id, false)}
                className="min-h-11 w-full sm:w-auto"
              >
                Cek Status Pembayaran
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setInvoice(null)}
                className="min-h-11 w-full sm:w-auto"
              >
                Buat Donasi Baru
              </Button>
            </div>
          )}
        </div>
      ) : (
        <DonationCheckoutFormView
          campaignId={campaign.id}
          isSubmitting={isLoading}
          onSubmit={handleCheckout}
        />
      )}
    </div>
  );
}
