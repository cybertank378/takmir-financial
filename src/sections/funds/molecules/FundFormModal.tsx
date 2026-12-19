"use client";

import { useEffect, useState } from "react";
import type {
  CreateFundRequestDTO,
  UpdateFundRequestDTO,
} from "@/modules/funds/domain/dto/FundRequestDTO";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import FormControl from "@/shared-ui/components/Form/FormControl";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField from "@/shared-ui/components/SelectField";
import TextField from "@/shared-ui/components/TextField";

export interface FundFormModalProps {
  readonly open: boolean;
  readonly initialFund?: FundResponseDTO | null;
  readonly isSubmitting?: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (dto: CreateFundRequestDTO) => Promise<void>;
  readonly onUpdate?: (id: string, dto: UpdateFundRequestDTO) => Promise<void>;
}

const RESTRICTION_OPTIONS = [
  { label: "Dana Tidak Terikat (Operasional)", value: "UNRESTRICTED" },
  { label: "Dana Terikat (Pembangunan / Zakat / Sosial)", value: "RESTRICTED" },
];

export function FundFormModal({
  open,
  initialFund = null,
  isSubmitting = false,
  onClose,
  onSubmit,
  onUpdate,
}: FundFormModalProps) {
  const { isOnline } = useNetworkStatus();
  const isEditMode = Boolean(initialFund);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [restrictionType, setRestrictionType] =
    useState<FundRestrictionType>("RESTRICTED");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialFund) {
      setCode(initialFund.code);
      setName(initialFund.name);
      setRestrictionType(initialFund.restrictionType);
      setError(null);
    } else if (open && !initialFund) {
      setCode("");
      setName("");
      setRestrictionType("RESTRICTED");
      setError(null);
    }
  }, [initialFund, open]);

  const handleClose = () => {
    if (isSubmitting) return;
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    if (!isEditMode && cleanCode.length < 2) {
      setError("Kode pos dana minimal 2 karakter.");
      return;
    }
    if (cleanName.length < 3) {
      setError("Nama pos dana minimal 3 karakter.");
      return;
    }
    setError(null);
    if (isEditMode && initialFund && onUpdate) {
      await onUpdate(initialFund.id, { name: cleanName });
    } else {
      await onSubmit({
        code: cleanCode,
        name: cleanName,
        restrictionType,
      });
    }
    setCode("");
    setName("");
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEditMode ? "Edit Pos Dana ISAK 35" : "Tambah Pos Dana ISAK 35"}
      subtitle={
        isEditMode
          ? "Perbarui nama pos dana tanpa mengubah riwayat saldo double-entry."
          : "Buat pos dana baru untuk memisahkan alokasi operasional atau dana terikat masjid."
      }
      size="sm"
    >
      <div className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        ) : null}

        <FormControl>
          <TextField
            label="Kode Pos Dana"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Contoh: QURBAN-2026"
            disabled={isSubmitting || isEditMode}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Nama Pos Dana"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Dana Qurban Idul Adha"
            disabled={isSubmitting}
            required
          />
        </FormControl>

        <FormControl>
          <SelectField
            label="Kategori Pembatasan ISAK 35"
            value={restrictionType}
            onChange={(val) =>
              setRestrictionType(String(val) as FundRestrictionType)
            }
            options={RESTRICTION_OPTIONS}
            disabled={isSubmitting || isEditMode}
          />
        </FormControl>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            color="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
            className="min-h-11"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="filled"
            color="primary"
            loading={isSubmitting}
            disabled={!isOnline || isSubmitting}
            onClick={() => void handleSubmit()}
            className="min-h-11"
          >
            {isEditMode ? "Simpan Perubahan" : "Simpan Pos Dana"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
