"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CreateCampaignRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import { useDonationApi } from "@/modules/donations/presentation/hooks/useDonationApi";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import { CampaignFormView } from "@/sections/donations/molecules/CampaignFormView";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export function CreateCampaignView() {
  const router = useRouter();
  const { paginate: paginateFunds } = useFundsApi();
  const { createCampaign, isLoading: isSubmitting } = useDonationApi();

  const [funds, setFunds] = useState<readonly FundResponseDTO[]>([]);
  const [isLoadingFunds, setIsLoadingFunds] = useState(true);

  useEffect(() => {
    let active = true;
    const loadFunds = async () => {
      setIsLoadingFunds(true);
      try {
        const res = await paginateFunds({ page: 1, limit: 100 });
        if (!active) return;
        setFunds(res.items);
      } catch (err) {
        if (!active) return;
        showErrorToast(
          err instanceof Error ? err.message : "Gagal memuat daftar pos dana.",
        );
      } finally {
        if (active) setIsLoadingFunds(false);
      }
    };
    void loadFunds();
    return () => {
      active = false;
    };
  }, [paginateFunds]);

  const handleSubmit = async (dto: CreateCampaignRequestDTO) => {
    try {
      const created = await createCampaign(dto);
      showSuccessToast(`Kampanye "${created.title}" berhasil dibuat.`);
      router.push(PROTECTED_ROUTES.DONATIONS);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal membuat kampanye donasi.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            Buat Kampanye Donasi Baru
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Hubungkan kampanye ke Pos Dana ISAK 35 agar setiap donasi masuk
            otomatis tercatat di buku kas masjid.
          </p>
        </div>

        <Link href={PROTECTED_ROUTES.DONATIONS} className="w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            className="min-h-11 w-full sm:w-auto"
          >
            Kembali ke Donasi
          </Button>
        </Link>
      </div>

      {isLoadingFunds ? (
        <Card className="space-y-4 p-6">
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
        </Card>
      ) : (
        <CampaignFormView
          funds={funds}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onCancel={() => router.push(PROTECTED_ROUTES.DONATIONS)}
        />
      )}
    </div>
  );
}
