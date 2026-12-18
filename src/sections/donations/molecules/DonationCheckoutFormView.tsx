"use client";

import { HeartHandshake } from "lucide-react";
import { type FormEvent, useState } from "react";
import { MIN_DONATION_AMOUNT } from "@/modules/donations/application/usecases/CreateDonationCheckoutUseCase";
import type { CreateDonationCheckoutRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { DonationPaymentMethod } from "@/modules/donations/domain/entities/DonationEntity";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import CurrencyField from "@/shared-ui/components/CurrencyField";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import Switch from "@/shared-ui/components/Switch";
import TextField from "@/shared-ui/components/TextField";

export interface DonationCheckoutFormViewProps {
  readonly campaignId: string;
  readonly isSubmitting: boolean;
  readonly onSubmit: (dto: CreateDonationCheckoutRequestDTO) => Promise<void>;
}

const PRESET_AMOUNTS = [
  { value: 20_000, label: "Rp 20.000" },
  { value: 50_000, label: "Rp 50.000" },
  { value: 100_000, label: "Rp 100.000" },
  { value: 250_000, label: "Rp 250.000" },
] as const;

const PAYMENT_OPTIONS: readonly SelectOption[] = [
  { value: "QRIS", label: "QRIS (GoPay, OVO, Dana, Mobile Banking)" },
  {
    value: "VIRTUAL_ACCOUNT",
    label: "Virtual Account Bank Syariah / Nasional",
  },
];

export function DonationCheckoutFormView({
  campaignId,
  isSubmitting,
  onSubmit,
}: DonationCheckoutFormViewProps) {
  const { isOnline } = useNetworkStatus();
  const [amount, setAmount] = useState<number | null>(50_000);
  const [donorName, setDonorName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<DonationPaymentMethod>("QRIS");
  const [donorPhone, setDonorPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (
      !amount ||
      !Number.isSafeInteger(amount) ||
      amount < MIN_DONATION_AMOUNT
    ) {
      next.amount = `Minimal donasi adalah Rp ${new Intl.NumberFormat("id-ID").format(MIN_DONATION_AMOUNT)}.`;
    }
    if (!isAnonymous && donorName.trim().length < 2) {
      next.donorName = "Isi nama Anda atau aktifkan opsi Hamba Allah / Anonim.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate() || !amount) return;

    await onSubmit({
      campaignId,
      donorName: isAnonymous ? "Hamba Allah" : donorName.trim(),
      isAnonymous,
      amount,
      paymentMethod,
      donorPhone: donorPhone.trim() || undefined,
    });
  };

  return (
    <Card className="p-4 sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
            Pilih Nominal Cepat
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRESET_AMOUNTS.map((preset) => {
              const isSelected = amount === preset.value;
              return (
                <Button
                  key={preset.value}
                  type="button"
                  variant={isSelected ? "filled" : "outline"}
                  color="primary"
                  onClick={() => {
                    setAmount(preset.value);
                    setErrors((prev) => ({ ...prev, amount: "" }));
                  }}
                  disabled={isSubmitting}
                  className="min-h-11 font-mono text-xs tabular-nums sm:text-sm"
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>
        </div>

        <CurrencyField
          label="Atau Masukkan Nominal Donasi (Rp)"
          required
          value={amount}
          onChange={setAmount}
          error={errors.amount}
          helperText="Minimal donasi Rp 10.000 (bilangan bulat Rupiah)."
          disabled={isSubmitting}
        />

        <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3">
          <Switch
            checked={isAnonymous}
            onChange={(checked) => {
              setIsAnonymous(checked);
              if (checked) {
                setErrors((prev) => ({ ...prev, donorName: "" }));
              }
            }}
            label="Tampilkan sebagai Hamba Allah (Anonim)"
            disabled={isSubmitting}
          />
        </div>

        <FormGrid cols={2} className="grid-cols-1 md:grid-cols-2">
          <TextField
            label="Nama Donatur"
            placeholder={
              isAnonymous ? "Hamba Allah" : "Masukkan nama lengkap Anda"
            }
            value={isAnonymous ? "Hamba Allah" : donorName}
            onChange={(event) => setDonorName(event.target.value)}
            error={errors.donorName}
            disabled={isSubmitting || isAnonymous}
          />

          <TextField
            label="No. WhatsApp (Opsional untuk Kwitansi)"
            placeholder="0812xxxxxxxx"
            value={donorPhone}
            onChange={(event) => setDonorPhone(event.target.value)}
            disabled={isSubmitting}
          />
        </FormGrid>

        <SelectField
          label="Metode Pembayaran"
          options={PAYMENT_OPTIONS}
          value={paymentMethod}
          onChange={(event) =>
            setPaymentMethod(event.target.value as DonationPaymentMethod)
          }
          disabled={isSubmitting}
        />

        <Button
          type="submit"
          variant="filled"
          color="primary"
          loading={isSubmitting}
          disabled={!isOnline || isSubmitting}
          leftIcon={<HeartHandshake className="h-4 w-4" />}
          className="min-h-11 w-full text-base font-semibold"
        >
          {isOnline
            ? "Lanjutkan ke Pembayaran QRIS"
            : "Offline — Periksa Koneksi Anda"}
        </Button>
      </form>
    </Card>
  );
}
