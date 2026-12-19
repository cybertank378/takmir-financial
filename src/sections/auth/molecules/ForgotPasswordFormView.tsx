"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { ForgotPasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import TextField from "@/shared-ui/components/TextField";

export interface ForgotPasswordFormViewProps {
  readonly isLoading?: boolean;
  readonly onSubmit: (
    payload: ForgotPasswordRequestDTO,
  ) => Promise<void> | void;
}

export function ForgotPasswordFormView({
  isLoading = false,
  onSubmit,
}: ForgotPasswordFormViewProps) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Format email tidak valid");
      return;
    }
    setEmailError(undefined);
    await onSubmit({ email: trimmed });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Lupa Kata Sandi"
        subtitle="Masukkan email pengurus Anda untuk menerima tautan reset kata sandi."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Email Terdaftar"
            type="email"
            placeholder="bendahara@masjid.id"
            leftIcon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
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
            Kirim Tautan Reset
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
