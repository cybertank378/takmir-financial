"use client";

import { CalendarPlus } from "lucide-react";
import { useMemo, useState } from "react";
import type { CreatePledgeRequestDTO } from "@/modules/donations/domain/dto/DonationRequestDTO";
import type { CampaignResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { PledgeFrequency } from "@/modules/donations/domain/entities/PledgeEntity";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import CurrencyField from "@/shared-ui/components/CurrencyField";
import DateField from "@/shared-ui/components/DateField";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import TextField from "@/shared-ui/components/TextField";

export interface CreatePledgeModalProps {
  readonly open: boolean;
  readonly campaigns: readonly CampaignResponseDTO[];
  readonly isSubmitting?: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (dto: CreatePledgeRequestDTO) => Promise<void>;
}

const FREQUENCY_OPTIONS: readonly SelectOption[] = [
  { value: "WEEKLY", label: "Mingguan" },
  { value: "MONTHLY", label: "Bulanan" },
  { value: "YEARLY", label: "Tahunan" },
];

export function CreatePledgeModal({
  open,
  campaigns,
  isSubmitting = false,
  onClose,
  onSubmit,
}: CreatePledgeModalProps) {
  const { isOnline } = useNetworkStatus();
  const [campaignId, setCampaignId] = useState("");
  const [donorName, setDonorName] = useState("");
  const [donorContact, setDonorContact] = useState("");
  const [amount, setAmount] = useState<number>(100_000);
  const [frequency, setFrequency] = useState<PledgeFrequency>("MONTHLY");
  const [nextDueDate, setNextDueDate] = useState("");
  const [formError, setFormError] = useState<string | undefined>(undefined);

  const campaignOptions = useMemo<readonly SelectOption[]>(() => {
    return [
      { value: "", label: "-- Pilih Kampanye Tujuan --" },
      ...campaigns.map((c) => ({ value: c.id, label: c.title })),
    ];
  }, [campaigns]);

  const handleSave = async () => {
    if (!campaignId) {
      setFormError("Kampanye tujuan wajib dipilih.");
      return;
    }
    if (donorName.trim().length < 2) {
      setFormError("Nama donatur minimal 2 karakter.");
      return;
    }
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setFormError("Nominal ikrar wajib bilangan bulat lebih dari Rp 0.");
      return;
    }
    if (!nextDueDate) {
      setFormError("Tanggal jatuh tempo berikutnya wajib diisi.");
      return;
    }

    setFormError(undefined);
    await onSubmit({
      campaignId,
      donorName: donorName.trim(),
      donorContact: donorContact.trim() || null,
      amount,
      frequency,
      nextDueDate,
    });
    setDonorName("");
    setDonorContact("");
    setAmount(100_000);
    setNextDueDate("");
  };

  return (
    <Modal open={open} onClose={onClose} title="Catat Ikrar Donasi Rutin">
      <div className="space-y-4">
        <SelectField
          label="Kampanye Donasi Tujuan"
          required
          options={campaignOptions}
          value={campaignId}
          onChange={(e) => setCampaignId(e.target.value)}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            label="Nama Donatur Tetap"
            required
            placeholder="Contoh: H. Ahmad Fauzi"
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
          />
          <TextField
            label="Kontak (WhatsApp / Email)"
            placeholder="0812xxxxxxxx"
            value={donorContact}
            onChange={(e) => setDonorContact(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CurrencyField
            label="Nominal Ikrar (Rp)"
            required
            value={amount}
            onChange={(next) => setAmount(next ?? 0)}
          />
          <SelectField
            label="Frekuensi"
            required
            options={FREQUENCY_OPTIONS}
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as PledgeFrequency)}
          />
        </div>

        <DateField
          label="Tanggal Jatuh Tempo Berikutnya"
          required
          value={nextDueDate}
          onChange={(e) => setNextDueDate(e.target.value)}
        />

        {formError ? (
          <p className="text-xs font-medium text-red-600">{formError}</p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-11 w-full sm:w-auto"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="primary"
            loading={isSubmitting}
            disabled={!isOnline || isSubmitting}
            leftIcon={<CalendarPlus className="h-4 w-4" />}
            onClick={() => void handleSave()}
            className="min-h-11 w-full sm:w-auto"
          >
            Simpan Ikrar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
