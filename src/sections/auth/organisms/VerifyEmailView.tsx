"use client";

import { CheckCircle2, KeyRound, Mail, MailCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useState } from "react";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { AuthShellCard } from "@/sections/auth/molecules/AuthShellCard";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { FormActions } from "@/shared-ui/components/Form/FormActions";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormLayout from "@/shared-ui/components/Form/FormLayout";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

function VerifyEmailViewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const initialOtp = searchParams.get("otp") ?? searchParams.get("token") ?? "";
  const { verifyEmail, isLoading } = useAuthApi();

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState(initialOtp);
  const [verified, setVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();

  useEffect(() => {
    if (initialEmail && /^\d{6}$/.test(initialOtp)) {
      void verifyEmail({ email: initialEmail, otp: initialOtp })
        .then(() => {
          setVerified(true);
          showSuccessToast("Email berhasil diverifikasi.");
        })
        .catch((err) => {
          const msg =
            err instanceof Error ? err.message : "Kode OTP tidak valid.";
          setErrorMsg(msg);
          showErrorToast(msg);
        });
    }
  }, [initialEmail, initialOtp, verifyEmail]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedEmail = email.trim();
    const cleanedOtp = otp.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setErrorMsg("Format email tidak valid.");
      return;
    }
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setErrorMsg("Kode OTP wajib berupa 6 digit angka.");
      return;
    }

    setErrorMsg(undefined);
    try {
      await verifyEmail({ email: cleanedEmail, otp: cleanedOtp });
      setVerified(true);
      showSuccessToast("Email berhasil diverifikasi.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Verifikasi email gagal.";
      setErrorMsg(msg);
      showErrorToast(msg);
    }
  };

  if (verified) {
    return (
      <AuthShellCard activeTab="none">
        <div className="flex flex-col items-center space-y-4 py-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <StatusPill label="Terverifikasi" tone="emerald" />
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            Email Berhasil Diverifikasi
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Akun pengurus Anda telah aktif. Silakan masuk ke dashboard
            TakmirAmanah.
          </p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => router.push(ROUTES.LOGIN)}
            className="min-h-11 w-full"
          >
            Lanjut ke Halaman Masuk
          </Button>
        </div>
      </AuthShellCard>
    );
  }

  return (
    <AuthShellCard activeTab="none">
      <form onSubmit={handleSubmit} noValidate>
        <FormLayout
          title="Verifikasi Email Pengurus"
          subtitle="Masukkan email dan kode OTP 6 digit yang dikirimkan ke kotak masuk Anda."
          className="p-0 shadow-none"
        >
          <FormControl>
            <TextField
              label="Email Pengurus"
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
              error={errorMsg}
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
              leftIcon={<MailCheck className="h-4 w-4" />}
              className="min-h-11 w-full"
            >
              Verifikasi Email
            </Button>
          </FormActions>
        </FormLayout>
      </form>
    </AuthShellCard>
  );
}

export function VerifyEmailView() {
  return (
    <Suspense
      fallback={
        <AuthShellCard activeTab="none" showTenantBadge={false}>
          <Skeleton height={200} />
        </AuthShellCard>
      }
    >
      <VerifyEmailViewInner />
    </Suspense>
  );
}
