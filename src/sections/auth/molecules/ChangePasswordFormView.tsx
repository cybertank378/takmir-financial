"use client";

import { Lock } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import TextField from "@/shared-ui/components/TextField";

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordFormViewProps {
  readonly isLoading?: boolean;
  readonly onSubmit: (payload: ChangePasswordPayload) => Promise<void> | void;
}

export function ChangePasswordFormView({
  isLoading = false,
  onSubmit,
}: ChangePasswordFormViewProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentPassword) {
      setError("Kata sandi saat ini wajib diisi");
      return;
    }
    if (newPassword.length < 8) {
      setError("Kata sandi baru minimal 8 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak cocok");
      return;
    }
    setError(undefined);
    await onSubmit({ currentPassword, newPassword });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Ubah Kata Sandi"
        subtitle="Perbarui kata sandi akun Anda secara berkala untuk keamanan data keuangan masjid."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Kata Sandi Saat Ini"
            type="password"
            leftIcon={Lock}
            enablePasswordToggle
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Kata Sandi Baru"
            type="password"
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
            leftIcon={Lock}
            enablePasswordToggle
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={error}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormActions align="right" className="border-t-0 pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isLoading}
            className="w-full"
          >
            Perbarui Kata Sandi
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
