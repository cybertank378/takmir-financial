"use client";

import { KeyRound, Lock, Mail } from "lucide-react";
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
  readonly initialEmail?: string;
  readonly initialOtp?: string;
  readonly isLoading?: boolean;
  readonly onSubmit: (payload: ResetPasswordRequestDTO) => Promise<void> | void;
}

export function ResetPasswordFormView({
  initialEmail = "",
  initialOtp = "",
  isLoading = false,
  onSubmit,
}: ResetPasswordFormViewProps) {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState(initialOtp);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedEmail = email.trim();
    const cleanedOtp = otp.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setError("Format email tidak valid");
      return;
    }
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setError("Kode OTP wajib berupa 6 digit angka");
      return;
    }
    if (newPassword.length < 8) {
      setError("Kata sandi baru minimal 8 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok");
      return;
    }
    setError(undefined);
    await onSubmit({
      email: cleanedEmail,
      otp: cleanedOtp,
      newPassword,
      confirmPassword,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Atur Ulang Kata Sandi"
        subtitle="Masukkan email, kode OTP 6 digit, dan buat kata sandi baru yang kuat."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Email"
            type="email"
            placeholder="bendahara@masjid.id"
            leftIcon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Kode OTP (6 Digit)"
            type="text"
            inputMode="numeric"
            placeholder="123456"
            leftIcon={KeyRound}
            maxLengthValue={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            disabled={isLoading}
            required
          />
        </FormControl>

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
            className="min-h-11 w-full"
          >
            Simpan Kata Sandi Baru
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
