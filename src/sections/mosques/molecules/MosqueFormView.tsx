"use client";

import { Building2, Globe, MapPin } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import type { UpdateMosqueProfileRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { MosqueStatusBadge } from "@/sections/mosques/atoms/MosqueStatusBadge";
import { Button } from "@/shared-ui/components/Button";
import CurrencyField from "@/shared-ui/components/CurrencyField";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import Switch from "@/shared-ui/components/Switch";
import TextField from "@/shared-ui/components/TextField";

export interface MosqueFormViewProps {
  readonly initialData: MosqueResponseDTO;
  readonly isLoading?: boolean;
  readonly canEditGovernance?: boolean;
  readonly onSubmit: (
    payload: UpdateMosqueProfileRequestDTO,
  ) => Promise<void> | void;
}

export function MosqueFormView({
  initialData,
  isLoading = false,
  canEditGovernance = true,
  onSubmit,
}: MosqueFormViewProps) {
  const [name, setName] = useState(initialData.name);
  const [customDomain, setCustomDomain] = useState(
    initialData.customDomain ?? "",
  );
  const [address, setAddress] = useState(initialData.address ?? "");
  const [timezone, setTimezone] = useState(initialData.timezone);
  const [approvalThreshold, setApprovalThreshold] = useState<number | null>(
    initialData.approvalThreshold,
  );
  const [publicTransparencyEnabled, setPublicTransparencyEnabled] = useState(
    initialData.publicTransparencyEnabled,
  );
  const [nameError, setNameError] = useState<string | undefined>();

  useEffect(() => {
    setName(initialData.name);
    setCustomDomain(initialData.customDomain ?? "");
    setAddress(initialData.address ?? "");
    setTimezone(initialData.timezone);
    setApprovalThreshold(initialData.approvalThreshold);
    setPublicTransparencyEnabled(initialData.publicTransparencyEnabled);
  }, [initialData]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (name.trim().length < 3) {
      setNameError("Nama masjid minimal 3 karakter");
      return;
    }
    setNameError(undefined);

    const payload: UpdateMosqueProfileRequestDTO = {
      name: name.trim(),
      customDomain: customDomain.trim() || null,
      address: address.trim() || null,
      timezone: timezone.trim() || "Asia/Jakarta",
      version: initialData.version,
      ...(canEditGovernance
        ? {
            approvalThreshold: approvalThreshold ?? 0,
            publicTransparencyEnabled,
          }
        : {}),
    };

    await onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Profil & Pengaturan Masjid"
        subtitle="Atur identitas masjid, batas nominal persetujuan Ketua DKM, dan transparansi portal publik."
        className="p-0 shadow-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-slate-50 px-4 py-3">
          <div>
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              Subdomain Portal
            </p>
            <p className="font-mono text-sm font-semibold text-[var(--color-text-primary)]">
              {initialData.slug}
            </p>
          </div>
          <MosqueStatusBadge status={initialData.status} />
        </div>

        <FormGrid cols={2}>
          <FormControl>
            <TextField
              label="Nama Masjid / Musholla"
              leftIcon={Building2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={nameError}
              disabled={isLoading}
              required
            />
          </FormControl>

          <FormControl>
            <TextField
              label="Domain Kustom (Opsional)"
              placeholder="keuangan.masjidalikhlas.or.id"
              leftIcon={Globe}
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              disabled={isLoading}
            />
          </FormControl>
        </FormGrid>

        <FormControl>
          <TextField
            label="Alamat Lengkap Masjid"
            leftIcon={MapPin}
            placeholder="Jl. Masjid Raya No. 1, Kota Tangerang"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            disabled={isLoading}
          />
        </FormControl>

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
            <TextField
              label="Zona Waktu"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={isLoading}
            />
          </FormControl>
        </FormGrid>

        <FormControl>
          <div className="rounded-lg border border-[var(--color-border)] bg-white p-4">
            <Switch
              label="Aktifkan Portal Transparansi Publik & Layar TV Masjid 16:9"
              checked={publicTransparencyEnabled}
              onChange={setPublicTransparencyEnabled}
              disabled={isLoading || !canEditGovernance}
              variant="success"
            />
          </div>
        </FormControl>

        <FormActions align="right">
          <Button type="submit" variant="primary" size="lg" loading={isLoading}>
            Simpan Perubahan
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
