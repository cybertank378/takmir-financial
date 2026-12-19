"use client";

import { Save } from "lucide-react";
import { type FormEvent, useState } from "react";
import type { CreateCampaignRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { FundRestrictionBadge } from "@/sections/journals/atoms/FundRestrictionBadge";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import CurrencyField from "@/shared-ui/components/CurrencyField";
import DateField from "@/shared-ui/components/DateField";
import FormActions from "@/shared-ui/components/Form/FormActions";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import TextField from "@/shared-ui/components/TextField";

export interface CampaignFormViewProps {
  readonly funds: readonly FundResponseDTO[];
  readonly isSubmitting: boolean;
  readonly onSubmit: (dto: CreateCampaignRequestDTO) => Promise<void>;
  readonly onCancel?: () => void;
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function CampaignFormView({
  funds,
  isSubmitting,
  onSubmit,
  onCancel,
}: CampaignFormViewProps) {
  const { isOnline } = useNetworkStatus();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [fundId, setFundId] = useState(funds[0]?.id ?? "");
  const [targetAmount, setTargetAmount] = useState<number | null>(null);
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [qrisPayload, setQrisPayload] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedFund = funds.find((fund) => fund.id === fundId);
  const fundOptions: SelectOption[] = funds.map((fund) => ({
    value: fund.id,
    label: `${fund.code} — ${fund.name}`,
  }));

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (title.trim().length < 3) {
      next.title = "Judul kampanye minimal 3 karakter.";
    }
    if (slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) {
      next.slug = "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).";
    }
    if (!fundId) {
      next.fundId = "Pilih pos dana ISAK 35 tujuan.";
    }
    if (
      !targetAmount ||
      !Number.isSafeInteger(targetAmount) ||
      targetAmount <= 0
    ) {
      next.targetAmount = "Target dana wajib bilangan bulat lebih dari Rp 0.";
    }
    if (!startDate) {
      next.startDate = "Tanggal mulai wajib diisi.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate() || !targetAmount) return;

    await onSubmit({
      fundId,
      title: title.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || null,
      targetAmount,
      startDate,
      endDate: endDate || null,
      qrisPayload: qrisPayload.trim() || null,
    });
  };

  return (
    <Card className="p-4 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <FormGrid cols={2} className="grid-cols-1 md:grid-cols-2">
          <TextField
            label="Judul Kampanye Donasi"
            placeholder="Contoh: Pembangunan Tempat Wudhu & Renovasi Kubah"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            error={errors.title}
            disabled={isSubmitting}
          />

          <TextField
            label="Slug URL Publik (Opsional)"
            placeholder="contoh: renovasi-kubah-2026"
            value={slug}
            onChange={(event) => setSlug(event.target.value.toLowerCase())}
            error={errors.slug}
            helperText="Tautan donasi jamaah: /donate/<slug>"
            disabled={isSubmitting}
          />

          <SelectField
            label="Pos Dana ISAK 35 Tujuan"
            placeholder="Pilih pos dana..."
            options={fundOptions}
            value={fundId}
            onChange={(event) => setFundId(event.target.value)}
            error={errors.fundId}
            disabled={isSubmitting}
          />

          <CurrencyField
            label="Target Dana (Rp)"
            required
            value={targetAmount}
            onChange={setTargetAmount}
            error={errors.targetAmount}
            disabled={isSubmitting}
          />

          <DateField
            label="Tanggal Mulai"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            error={errors.startDate}
            disabled={isSubmitting}
          />

          <DateField
            label="Tanggal Berakhir (Opsional)"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            disabled={isSubmitting}
          />
        </FormGrid>

        {selectedFund ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--color-bg-subtle)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">
            <span>Klasifikasi Dana ISAK 35:</span>
            <FundRestrictionBadge
              restrictionType={selectedFund.restrictionType}
            />
          </div>
        ) : null}

        <TextField
          label="Deskripsi Program (Opsional)"
          placeholder="Jelaskan peruntukan dana agar transparan bagi jamaah..."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={isSubmitting}
        />

        <TextField
          label="Static QRIS Payload (Opsional)"
          placeholder="Tempel string QRIS masjid jika menggunakan QRIS statis"
          value={qrisPayload}
          onChange={(event) => setQrisPayload(event.target.value)}
          disabled={isSubmitting}
        />

        <FormActions
          align="right"
          className="flex-col-reverse sm:flex-row sm:items-center"
        >
          {onCancel ? (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSubmitting}
              className="min-h-11 w-full sm:w-auto"
            >
              Batal
            </Button>
          ) : null}
          <Button
            type="submit"
            variant="filled"
            color="primary"
            loading={isSubmitting}
            disabled={!isOnline || isSubmitting}
            leftIcon={<Save className="h-4 w-4" />}
            className="min-h-11 w-full sm:w-auto"
          >
            {isOnline ? "Simpan Kampanye" : "Offline — Tidak Dapat Menyimpan"}
          </Button>
        </FormActions>
      </form>
    </Card>
  );
}
