"use client";

import { useState } from "react";
import type { CreateAccountRequestDTO } from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type {
  AccountType,
  NormalBalance,
} from "@/modules/accounts/domain/entities/AccountEntity";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import FormControl from "@/shared-ui/components/Form/FormControl";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField from "@/shared-ui/components/SelectField";
import TextField from "@/shared-ui/components/TextField";

export interface CreateAccountModalProps {
  readonly open: boolean;
  readonly funds: readonly FundResponseDTO[];
  readonly isSubmitting?: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (dto: CreateAccountRequestDTO) => Promise<void>;
}

const ACCOUNT_TYPE_OPTIONS: { label: string; value: AccountType }[] = [
  { label: "Aset (Kas / Bank)", value: "ASSET" },
  { label: "Liabilitas (Kewajiban)", value: "LIABILITY" },
  { label: "Aset Neto", value: "NET_ASSET" },
  { label: "Penghasilan (Pemasukan)", value: "REVENUE" },
  { label: "Beban (Pengeluaran)", value: "EXPENSE" },
];

const NORMAL_BALANCE_OPTIONS: { label: string; value: NormalBalance }[] = [
  { label: "DEBIT (Aset & Beban)", value: "DEBIT" },
  { label: "CREDIT (Liabilitas, Aset Neto, Penghasilan)", value: "CREDIT" },
];

function defaultNormalBalance(type: AccountType): NormalBalance {
  return type === "ASSET" || type === "EXPENSE" ? "DEBIT" : "CREDIT";
}

export function CreateAccountModal({
  open,
  funds,
  isSubmitting = false,
  onClose,
  onSubmit,
}: CreateAccountModalProps) {
  const { isOnline } = useNetworkStatus();
  const [fundId, setFundId] = useState(funds[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("EXPENSE");
  const [normalBalance, setNormalBalance] = useState<NormalBalance>("DEBIT");
  const [error, setError] = useState<string | null>(null);

  const fundOptions = funds.map((f) => ({
    label: `${f.code} · ${f.name}`,
    value: f.id,
  }));

  const handleTypeChange = (val: string) => {
    const nextType = val as AccountType;
    setAccountType(nextType);
    setNormalBalance(defaultNormalBalance(nextType));
  };

  const handleSubmit = async () => {
    const resolvedFundId = fundId || funds[0]?.id || "";
    if (!resolvedFundId) {
      setError("Pilih pos dana ISAK 35 terlebih dahulu.");
      return;
    }
    if (!code.trim() || !name.trim()) {
      setError("Kode dan nama akun wajib diisi.");
      return;
    }
    setError(null);
    await onSubmit({
      fundId: resolvedFundId,
      code: code.trim(),
      name: name.trim(),
      accountType,
      normalBalance,
    });
    setCode("");
    setName("");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tambah Akun COA Baru"
      subtitle="Tambahkan akun pembukuan baru sesuai standar ISAK 35."
      size="md"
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
          <SelectField
            label="Pos Dana ISAK 35"
            value={fundId || funds[0]?.id || ""}
            onChange={(val) => setFundId(String(val))}
            options={fundOptions}
            placeholder="Pilih pos dana"
          />
        </FormControl>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormControl>
            <TextField
              label="Kode Akun"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Contoh: 5105"
              required
            />
          </FormControl>
          <FormControl>
            <SelectField
              label="Tipe Akun"
              value={accountType}
              onChange={(val) => handleTypeChange(String(val))}
              options={ACCOUNT_TYPE_OPTIONS}
            />
          </FormControl>
        </div>

        <FormControl>
          <TextField
            label="Nama Akun"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Beban Pemeliharaan Sound System"
            required
          />
        </FormControl>

        <FormControl>
          <SelectField
            label="Saldo Normal"
            value={normalBalance}
            onChange={(val) => setNormalBalance(String(val) as NormalBalance)}
            options={NORMAL_BALANCE_OPTIONS}
          />
        </FormControl>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            color="secondary"
            onClick={onClose}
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
            Simpan Akun
          </Button>
        </div>
      </div>
    </Modal>
  );
}
