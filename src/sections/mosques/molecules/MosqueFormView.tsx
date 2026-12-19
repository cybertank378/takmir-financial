"use client";

import { type FormEvent, useEffect, useState } from "react";
import type { UpdateMosqueProfileRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import CurrencyField from "@/shared-ui/components/CurrencyField";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import Switch from "@/shared-ui/components/Switch";

export interface MosqueFormViewProps {
  readonly initialData: MosqueResponseDTO;
  readonly isLoading?: boolean;
  readonly canEditGovernance?: boolean;
  readonly onSubmit: (
    payload: UpdateMosqueProfileRequestDTO,
  ) => Promise<void> | void;
}

const TIMEZONE_OPTIONS: readonly SelectOption[] = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura" },
];

export function MosqueFormView({
  initialData,
  isLoading = false,
  canEditGovernance = true,
  onSubmit,
}: MosqueFormViewProps) {
  const { isOnline } = useNetworkStatus();
  const [timezone, setTimezone] = useState(
    initialData.timezone || "Asia/Jakarta",
  );
  const [approvalThreshold, setApprovalThreshold] = useState<number | null>(
    initialData.approvalThreshold,
  );
  const [publicTransparencyEnabled, setPublicTransparencyEnabled] = useState(
    initialData.publicTransparencyEnabled,
  );

  useEffect(() => {
    setTimezone(initialData.timezone || "Asia/Jakarta");
    setApprovalThreshold(initialData.approvalThreshold);
    setPublicTransparencyEnabled(initialData.publicTransparencyEnabled);
  }, [initialData]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEditGovernance) return;

    const payload: UpdateMosqueProfileRequestDTO = {
      name: initialData.mosqueName || initialData.name,
      timezone: timezone.trim() || "Asia/Jakarta",
      version: initialData.version,
      approvalThreshold: approvalThreshold ?? 0,
      publicTransparencyEnabled,
    };

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Pengaturan Tata Kelola Keuangan & Transparansi"
        subtitle="Atur batas nominal persetujuan Ketua DKM, zona waktu jadwal sholat, serta visibilitas Portal Publik & Layar TV 16:9."
        className="p-0 shadow-none"
      >
        <FormGrid cols={2}>
          <FormControl>
            <CurrencyField
              label="Batas Nominal Approval Ketua DKM"
              helperText="Pengeluaran di atas nominal ini memerlukan persetujuan Ketua DKM (OWNER)."
              value={approvalThreshold}
              onChange={setApprovalThreshold}
              disabled={isLoading || !canEditGovernance}
            />
          </FormControl>

          <FormControl>
            <SelectField
              label="Zona Waktu Masjid"
              options={TIMEZONE_OPTIONS}
              value={timezone}
              onChange={(val) =>
                setTimezone(typeof val === "string" ? val : val.target.value)
              }
              disabled={isLoading || !canEditGovernance}
            />
          </FormControl>
        </FormGrid>

        <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Switch
            label="Aktifkan Portal Transparansi Publik & Layar TV Masjid 16:9"
            checked={publicTransparencyEnabled}
            onChange={setPublicTransparencyEnabled}
            disabled={isLoading || !canEditGovernance}
            variant="success"
          />

          {canEditGovernance ? (
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={isLoading}
              disabled={!isOnline || isLoading}
              className="min-h-11 shrink-0 sm:min-h-10"
            >
              Simpan Pengaturan
            </Button>
          ) : null}
        </div>
      </FormLayout>
    </form>
  );
}
