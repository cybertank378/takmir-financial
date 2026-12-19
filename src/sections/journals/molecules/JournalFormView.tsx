"use client";

import { ArrowLeftRight, MinusCircle, PlusCircle, Save } from "lucide-react";
import { type FormEvent, useState } from "react";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type {
  CreateJournalRequestDTO,
  JournalTransactionType,
} from "@/modules/journals/domain/dto/JournalRequestDTO";
import { FundRestrictionBadge } from "@/sections/journals/atoms/FundRestrictionBadge";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import CurrencyField from "@/shared-ui/components/CurrencyField";
import DateField from "@/shared-ui/components/DateField";
import FileUploadField from "@/shared-ui/components/FileUploadField";
import FormActions from "@/shared-ui/components/Form/FormActions";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import TextField from "@/shared-ui/components/TextField";

export interface JournalFormValues {
  readonly transactionType: JournalTransactionType;
  readonly transactionDate: string;
  readonly amount: number | null;
  readonly fundId: string;
  readonly targetFundId: string;
  readonly cashAccountId: string;
  readonly counterAccountId: string;
  readonly description: string;
  readonly receiptFile: File | null;
}

export interface JournalFormViewProps {
  readonly initialType?: JournalTransactionType;
  readonly isDraftOnly?: boolean;
  readonly funds: readonly FundResponseDTO[];
  readonly accounts: readonly AccountResponseDTO[];
  readonly isSubmitting: boolean;
  readonly onSubmit: (
    payload: CreateJournalRequestDTO,
    receiptFile: File | null,
  ) => Promise<void>;
  readonly onCancel?: () => void;
}

const TAB_ITEMS: readonly TabItem<JournalTransactionType>[] = [
  {
    value: "INCOME",
    label: "+ Pemasukan",
    icon: <PlusCircle className="h-4 w-4 text-emerald-600" />,
  },
  {
    value: "EXPENSE",
    label: "- Pengeluaran",
    icon: <MinusCircle className="h-4 w-4 text-red-600" />,
  },
  {
    value: "TRANSFER",
    label: "⇄ Pindah Buku",
    icon: <ArrowLeftRight className="h-4 w-4 text-amber-600" />,
  },
];

const ALLOWED_RECEIPT_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024;

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function JournalFormView({
  initialType = "INCOME",
  isDraftOnly = false,
  funds,
  accounts,
  isSubmitting,
  onSubmit,
  onCancel,
}: JournalFormViewProps) {
  const { isOnline } = useNetworkStatus();
  const [transactionType, setTransactionType] =
    useState<JournalTransactionType>(initialType);
  const [transactionDate, setTransactionDate] = useState<string>(
    getTodayIsoDate(),
  );
  const [amount, setAmount] = useState<number | null>(null);
  const [fundId, setFundId] = useState<string>(funds[0]?.id ?? "");
  const [targetFundId, setTargetFundId] = useState<string>("");
  const [cashAccountId, setCashAccountId] = useState<string>("");
  const [counterAccountId, setCounterAccountId] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedFund = funds.find((fund) => fund.id === fundId);

  const fundOptions: SelectOption[] = funds.map((fund) => ({
    value: fund.id,
    label: `${fund.code} — ${fund.name}`,
  }));

  const cashAccounts = accounts.filter(
    (acc) => acc.isActive && acc.accountType === "ASSET",
  );
  const cashAccountOptions: SelectOption[] = cashAccounts.map((acc) => ({
    value: acc.id,
    label: `${acc.code} — ${acc.name}`,
  }));

  const counterAccounts = accounts.filter((acc) => {
    if (!acc.isActive) return false;
    if (transactionType === "INCOME") return acc.accountType === "REVENUE";
    if (transactionType === "EXPENSE") return acc.accountType === "EXPENSE";
    return acc.accountType === "ASSET";
  });

  const counterAccountOptions: SelectOption[] = counterAccounts.map((acc) => ({
    value: acc.id,
    label: `${acc.code} — ${acc.name}`,
  }));

  const handleTabChange = (nextType: JournalTransactionType) => {
    setTransactionType(nextType);
    setCounterAccountId("");
    setTargetFundId("");
    setErrors({});
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!transactionDate) {
      nextErrors.transactionDate = "Tanggal transaksi wajib diisi.";
    }
    if (!amount || !Number.isSafeInteger(amount) || amount <= 0) {
      nextErrors.amount = "Nominal wajib bilangan bulat lebih dari Rp 0.";
    }
    if (!fundId) {
      nextErrors.fundId = "Pilih pos dana terlebih dahulu.";
    }
    if (!cashAccountId) {
      nextErrors.cashAccountId =
        transactionType === "TRANSFER"
          ? "Pilih akun kas/bank asal."
          : "Pilih akun kas/bank.";
    }
    if (!counterAccountId) {
      nextErrors.counterAccountId =
        transactionType === "INCOME"
          ? "Pilih sumber pemasukan."
          : transactionType === "EXPENSE"
            ? "Pilih pos pengeluaran."
            : "Pilih akun kas/bank tujuan.";
    }
    if (
      transactionType === "TRANSFER" &&
      cashAccountId &&
      counterAccountId &&
      cashAccountId === counterAccountId
    ) {
      nextErrors.counterAccountId =
        "Akun tujuan pindah buku tidak boleh sama dengan akun asal.";
    }
    if (!description.trim() || description.trim().length < 3) {
      nextErrors.description = "Keterangan transaksi minimal 3 karakter.";
    }
    if (receiptFile) {
      if (!ALLOWED_RECEIPT_MIME_TYPES.has(receiptFile.type)) {
        nextErrors.receiptFile =
          "Format bukti hanya boleh JPG, PNG, WEBP, atau PDF.";
      } else if (receiptFile.size > MAX_RECEIPT_SIZE_BYTES) {
        nextErrors.receiptFile = "Ukuran file bukti maksimal 5 MB.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate() || !amount) return;

    const payload: CreateJournalRequestDTO = {
      transactionType,
      transactionDate,
      description: description.trim(),
      ...(isDraftOnly ? { status: "DRAFT" as const } : {}),
      amount,
      fundId,
      targetFundId:
        transactionType === "TRANSFER" ? targetFundId || fundId : undefined,
      cashAccountId,
      counterAccountId,
    };

    await onSubmit(payload, receiptFile);
  };

  const cashAccountLabel =
    transactionType === "INCOME"
      ? "Masuk ke Kas / Bank"
      : transactionType === "EXPENSE"
        ? "Diambil dari Kas / Bank"
        : "Dari Kas / Bank Asal";

  const counterAccountLabel =
    transactionType === "INCOME"
      ? "Sumber Pemasukan"
      : transactionType === "EXPENSE"
        ? "Kategori Pengeluaran"
        : "Ke Kas / Bank Tujuan";

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-6 space-y-3">
        <Tabs
          items={TAB_ITEMS}
          value={transactionType}
          onChange={handleTabChange}
          variant="soft"
          ariaLabel="Jenis transaksi keuangan masjid"
          responsiveOverflow={false}
        />

        {selectedFund ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--color-bg-subtle)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">
            <span>Klasifikasi ISAK 35 Pos Dana Terpilih:</span>
            <FundRestrictionBadge
              restrictionType={selectedFund.restrictionType}
            />
          </div>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <FormGrid cols={2} className="grid-cols-1 md:grid-cols-2">
          <DateField
            label="Tanggal Transaksi"
            required
            value={transactionDate}
            onChange={(event) => setTransactionDate(event.target.value)}
            error={errors.transactionDate}
            disabled={isSubmitting}
          />

          <CurrencyField
            label="Nominal (Rp)"
            required
            value={amount}
            onChange={setAmount}
            error={errors.amount}
            helperText="Masukkan angka Rupiah bulat tanpa koma/desimal."
            disabled={isSubmitting}
          />

          <SelectField
            label={
              transactionType === "TRANSFER" ? "Pos Dana Asal" : "Pos Dana"
            }
            placeholder="Pilih pos dana..."
            options={fundOptions}
            value={fundId}
            onChange={(event) => setFundId(event.target.value)}
            error={errors.fundId}
            disabled={isSubmitting}
          />

          {transactionType === "TRANSFER" ? (
            <SelectField
              label="Pos Dana Tujuan (Opsional)"
              placeholder="Sama dengan pos dana asal"
              options={fundOptions}
              value={targetFundId}
              onChange={(event) => setTargetFundId(event.target.value)}
              disabled={isSubmitting}
            />
          ) : null}

          <SelectField
            label={cashAccountLabel}
            placeholder="Pilih kas atau rekening bank..."
            options={cashAccountOptions}
            value={cashAccountId}
            onChange={(event) => setCashAccountId(event.target.value)}
            error={errors.cashAccountId}
            disabled={isSubmitting}
          />

          <SelectField
            label={counterAccountLabel}
            placeholder="Pilih pos akun..."
            options={counterAccountOptions}
            value={counterAccountId}
            onChange={(event) => setCounterAccountId(event.target.value)}
            error={errors.counterAccountId}
            disabled={isSubmitting}
          />
        </FormGrid>

        <TextField
          label="Keterangan Transaksi"
          placeholder={
            transactionType === "INCOME"
              ? "Contoh: Infak Kotak Amal Jumat Pekan ke-2"
              : transactionType === "EXPENSE"
                ? "Contoh: Pembayaran tagihan listrik & air masjid bulan berjalan"
                : "Contoh: Setor tunai kas operasional ke Rekening BSI Masjid"
          }
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={errors.description}
          disabled={isSubmitting}
        />

        <FileUploadField
          label="Foto Bukti Kwitansi / Nota (Opsional)"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          capture="environment"
          value={receiptFile}
          onChange={(file) => {
            setReceiptFile(file);
            setErrors((prev) => ({ ...prev, receiptFile: "" }));
          }}
          error={errors.receiptFile || undefined}
          helperText="JPG, PNG, WEBP, atau PDF (maks. 5 MB). Mendukung kamera langsung di HP/Tablet."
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
            {isOnline
              ? isDraftOnly
                ? "Simpan Draft Catatan Harian"
                : "Simpan Transaksi"
              : "Offline — Tidak Dapat Menyimpan"}
          </Button>
        </FormActions>
      </form>
    </Card>
  );
}
