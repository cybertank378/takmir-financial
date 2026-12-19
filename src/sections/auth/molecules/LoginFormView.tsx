"use client";

import { Lock, LogIn, User } from "lucide-react";
import { type FormEvent, useState } from "react";
import type { LoginRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { EXTERNAL_URLS } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import TextField from "@/shared-ui/components/TextField";

export interface LoginFormViewProps {
  readonly isLoading?: boolean;
  readonly isDisabled?: boolean;
  readonly submitLabel?: string;
  readonly onSubmit: (payload: LoginRequestDTO) => Promise<void> | void;
}

export function LoginFormView({
  isLoading = false,
  isDisabled = false,
  submitLabel = "Masuk ke Dashboard",
  onSubmit,
}: LoginFormViewProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [identifierError, setIdentifierError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isDisabled || isLoading) {
      return;
    }

    const trimmed = identifier.trim();
    const isValidIdentifier = trimmed.includes("@")
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
      : /^[a-zA-Z0-9._-]{3,}$/.test(trimmed);
    const nextIdentifierError = !trimmed
      ? "Email atau username wajib diisi"
      : !isValidIdentifier
        ? "Format email atau username tidak valid"
        : undefined;
    const nextPasswordError =
      password.length < 6 ? "Password minimal 6 karakter" : undefined;

    setIdentifierError(nextIdentifierError);
    setPasswordError(nextPasswordError);

    if (nextIdentifierError || nextPasswordError) {
      return;
    }

    await onSubmit({ identifier: trimmed, email: trimmed, password });
  };

  const formLocked = isLoading || isDisabled;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Masuk ke TakmirAmanah"
        subtitle="Kelola keuangan masjid berbasis ISAK 35 secara transparan dan amanah."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Username atau Email"
            type="text"
            placeholder="bendahara@masjid.id atau username"
            leftIcon={User}
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            error={identifierError}
            disabled={formLocked}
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
            disabled={formLocked}
            autoComplete="current-password"
            required
          />
        </FormControl>

        <div className="flex items-center justify-end text-sm">
          <a
            href={EXTERNAL_URLS.TAKMIR_DIGITAL_FORGOT_PASSWORD}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--color-primary-600)] hover:underline"
          >
            Lupa kata sandi?
          </a>
        </div>

        <FormActions align="right" className="border-t-0 pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isLoading}
            disabled={formLocked}
            leftIcon={<LogIn className="h-4 w-4" />}
            className="min-h-11 w-full"
          >
            {submitLabel}
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
