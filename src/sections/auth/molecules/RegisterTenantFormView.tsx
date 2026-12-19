"use client";

import { Globe, Lock, Mail, Phone, User } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import type { RegisterTenantRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { TENANT_SLUG_REGEX } from "@/modules/auth/infrastructure/validators/auth.validator";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import TextField from "@/shared-ui/components/TextField";

export interface RegisterTenantFormViewProps {
  readonly isLoading?: boolean;
  readonly onSubmit: (
    payload: RegisterTenantRequestDTO,
  ) => Promise<void> | void;
}

export function RegisterTenantFormView({
  isLoading = false,
  onSubmit,
}: RegisterTenantFormViewProps) {
  const [mosqueName, setMosqueName] = useState("");
  const [tenantSlug, setTenantSlug] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const handleMosqueNameChange = (value: string) => {
    setMosqueName(value);
    if (!tenantSlug) {
      const suggested = value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
      setTenantSlug(suggested);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: Record<string, string | undefined> = {};
    if (mosqueName.trim().length < 3) {
      nextErrors.mosqueName = "Nama masjid minimal 3 karakter";
    }
    if (
      tenantSlug.trim().length < 3 ||
      !TENANT_SLUG_REGEX.test(tenantSlug.trim())
    ) {
      nextErrors.tenantSlug =
        "Subdomain hanya boleh huruf kecil, angka, dan tanda hubung (-)";
    }
    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Nama ketua DKM minimal 2 karakter";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Format email tidak valid";
    }
    if (password.length < 8) {
      nextErrors.password = "Kata sandi minimal 8 karakter";
    }

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    await onSubmit({
      mosqueName: mosqueName.trim(),
      tenantSlug: tenantSlug.trim().toLowerCase(),
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      phone: phone.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout
        title="Daftarkan Masjid Anda"
        subtitle="Buat portal keuangan ISAK 35 dan layar transparansi TV untuk jamaah."
        className="p-0 shadow-none"
      >
        <FormControl>
          <TextField
            label="Nama Masjid / Musholla"
            placeholder="Masjid Agung Al-Ikhlas"
            leftIcon={MasjidIcon}
            value={mosqueName}
            onChange={(e) => handleMosqueNameChange(e.target.value)}
            error={errors.mosqueName}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Subdomain Portal Masjid"
            placeholder="masjid-al-ikhlas"
            helperText="Akses portal publik: <subdomain>.ltmnukotatangerang.com"
            leftIcon={Globe}
            value={tenantSlug}
            onChange={(e) => setTenantSlug(e.target.value.toLowerCase())}
            error={errors.tenantSlug}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Nama Lengkap Ketua DKM"
            placeholder="H. Ahmad Fauzi"
            leftIcon={User}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Email Pengurus"
            type="email"
            placeholder="ketua@masjid.id"
            leftIcon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Nomor WhatsApp (Opsional)"
            type="tel"
            placeholder="081234567890"
            leftIcon={Phone}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={isLoading}
          />
        </FormControl>

        <FormControl>
          <TextField
            label="Kata Sandi"
            type="password"
            placeholder="Minimal 8 karakter"
            leftIcon={Lock}
            enablePasswordToggle
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={isLoading}
            required
          />
        </FormControl>

        <div className="text-center text-sm text-[var(--color-text-muted)]">
          Sudah memiliki akun pengurus?{" "}
          <Link
            href={ROUTES.LOGIN}
            className="font-semibold text-[var(--color-primary-600)] hover:underline"
          >
            Masuk di sini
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
            Daftar & Buat Portal Masjid
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
