"use client";

import { Lock, Mail } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { LoginRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import TextField from "@/shared-ui/components/TextField";

export interface LoginFormViewProps {
  readonly isLoading?: boolean;
  readonly onSubmit: (payload: LoginRequestDTO) => Promise<void> | void;
}

export function LoginFormView({
  isLoading = false,
  onSubmit,
}: LoginFormViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedEmail = email.trim();
    const isValidIdentifier = trimmedEmail.includes("@")
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
      : /^[a-zA-Z0-9._-]{3,}$/.test(trimmedEmail);
    const nextEmailError = !trimmedEmail
      ? "Email atau username wajib diisi"
      : !isValidIdentifier
        ? "Format email atau username tidak valid"
        : undefined;
    const nextPasswordError =
      password.length < 6 ? "Password minimal 6 karakter" : undefined;

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    await onSubmit({ email: trimmedEmail, password });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Masuk ke MasjidFin"
        subtitle="Kelola keuangan masjid berbasis ISAK 35 secara transparan dan amanah."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Email atau Username"
            type="text"
            placeholder="bendahara@masjid.id"
            leftIcon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
            disabled={isLoading}
            autoComplete="username"
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Kata Sandi"
            type="password"
            placeholder="Masukkan kata sandi"
            leftIcon={Lock}
            enablePasswordToggle
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
            disabled={isLoading}
            autoComplete="current-password"
            required
          />
        </FormControl>

        <div className="flex items-center justify-between text-sm">
          <Link
            href={ROUTES.FORGOT_PASSWORD}
            className="font-medium text-[var(--color-primary-600)] hover:underline"
          >
            Lupa kata sandi?
          </Link>
          <Link
            href={ROUTES.REGISTER}
            className="font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            Daftarkan Masjid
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
            Masuk
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
