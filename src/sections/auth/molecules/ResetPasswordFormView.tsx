"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { ResetPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import TextField from "@/shared-ui/components/TextField";

export interface ResetPasswordFormViewProps {
  readonly token: string;
  readonly isLoading?: boolean;
  readonly onSubmit: (payload: ResetPasswordRequestDTO) => Promise<void> | void;
}

export function ResetPasswordFormView({
  token,
  isLoading = false,
  onSubmit,
}: ResetPasswordFormViewProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setError("Kata sandi baru minimal 8 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok");
      return;
    }
    setError(undefined);
    await onSubmit({ token, newPassword });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Atur Ulang Kata Sandi"
        subtitle="Buat kata sandi baru yang kuat untuk akun pengurus MasjidFin Anda."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Kata Sandi Baru"
            type="password"
            placeholder="Minimal 8 karakter"
            leftIcon={Lock}
            enablePasswordToggle
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Konfirmasi Kata Sandi Baru"
            type="password"
            placeholder="Ulangi kata sandi baru"
            leftIcon={Lock}
            enablePasswordToggle
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={error}
            disabled={isLoading}
            required
          />
        </FormControl>

        <div className="text-center text-sm">
          <Link
            href={ROUTES.LOGIN}
            className="font-medium text-[var(--color-primary-600)] hover:underline"
          >
            Kembali ke halaman masuk
          </Link>
        </div>

        <FormActions align="right" className="border-t-0 pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isLoading}
            className="w-full"
          >
            Simpan Kata Sandi Baru
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
