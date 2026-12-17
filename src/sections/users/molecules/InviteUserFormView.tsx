"use client";

import { Mail, Phone, User } from "lucide-react";
import { type FormEvent, useState } from "react";
import type { InviteUserRequestDTO } from "@/modules/users/domain/dto/UserRequestDTO";
import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";
import { ROLE_OPTIONS } from "@/sections/users/molecules/UserTableView";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormGrid from "@/shared-ui/components/Form/FormGrid";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import SelectField from "@/shared-ui/components/SelectField";
import TextField from "@/shared-ui/components/TextField";

export interface InviteUserFormViewProps {
  readonly isLoading?: boolean;
  readonly onSubmit: (payload: InviteUserRequestDTO) => Promise<void> | void;
  readonly onCancel?: () => void;
}

export function InviteUserFormView({
  isLoading = false,
  onSubmit,
  onCancel,
}: InviteUserFormViewProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<TenantMemberRole>("TREASURER");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: Record<string, string | undefined> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Nama lengkap minimal 2 karakter";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Format email tidak valid";
    }

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    await onSubmit({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      role,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormLayout className="p-0 shadow-none">
        <FormControl>
          <TextField
            label="Nama Lengkap Pengurus"
            placeholder="Ustadz Hasan Basri"
            leftIcon={User}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormGrid cols={2}>
          <FormControl>
            <TextField
              label="Email"
              type="email"
              placeholder="bendahara@masjid.id"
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
              label="No. WhatsApp (Opsional)"
              type="tel"
              placeholder="081234567890"
              leftIcon={Phone}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isLoading}
            />
          </FormControl>
        </FormGrid>

        <FormControl>
          <SelectField
            label="Peran (Role) Pengurus"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(e) => setRole(e.target.value as TenantMemberRole)}
            disabled={isLoading}
            required
          />
        </FormControl>

        <FormActions align="right">
          {onCancel ? (
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              onClick={onCancel}
            >
              Batal
            </Button>
          ) : null}
          <Button type="submit" variant="primary" loading={isLoading}>
            Kirim Undangan
          </Button>
        </FormActions>
      </FormLayout>
    </form>
  );
}
