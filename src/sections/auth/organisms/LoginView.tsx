"use client";

import { AlertCircle, Clock3, MailWarning, WifiOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { LoginRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type {
  AuthUserDTO,
  PublicTenantIdentityDTO,
} from "@/modules/auth/domain/dto/AuthResponseDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { AuthShellCard } from "@/sections/auth/molecules/AuthShellCard";
import { DemoAccessCard } from "@/sections/auth/molecules/DemoAccessCard";
import { LoginFormView } from "@/sections/auth/molecules/LoginFormView";
import { isPlatformRole } from "@/security/rbacConfig";
import { EXTERNAL_URLS, ROUTES } from "@/shared/constants/routes";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface PostLoginRedirectResult {
  readonly target: string;
  readonly isExternal: boolean;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

export function resolvePostLoginTarget(
  user: Pick<AuthUserDTO, "role" | "onboardingRequired" | "tenantSlug">,
  redirectQuery?: string | null,
  currentHost?: string,
  baseDomain = DEFAULT_BASE_DOMAIN,
): PostLoginRedirectResult {
  if (user.onboardingRequired) {
    return {
      target: `${EXTERNAL_URLS.TAKMIR_DIGITAL_REGISTER}?mode=activate`,
      isExternal: true,
    };
  }

  if (isPlatformRole(user.role)) {
    return {
      target: ROUTES.DASHBOARD,
      isExternal: false,
    };
  }

  const safeTarget = redirectQuery?.startsWith("/dashboard")
    ? redirectQuery
    : ROUTES.DASHBOARD;

  const host = (currentHost ?? "").toLowerCase().split(":")[0];
  const isRootProdHost =
    host === `takmirdigital.${baseDomain}` || host === baseDomain;

  if (isRootProdHost && user.tenantSlug) {
    return {
      target: `https://${user.tenantSlug}.${baseDomain}${safeTarget}`,
      isExternal: true,
    };
  }

  return {
    target: safeTarget,
    isExternal: false,
  };
}

interface ApiErrorLike {
  status?: number;
  statusCode?: number;
  code?: string;
  message?: string;
  details?: { retryAfterSeconds?: number };
}

function extractRetrySeconds(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const err = error as ApiErrorLike;
  const status = err.status ?? err.statusCode;
  if (status !== 429) return null;
  const seconds = err.details?.retryAfterSeconds;
  return typeof seconds === "number" && seconds > 0 ? seconds : 60;
}

function isUnverifiedEmailError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as ApiErrorLike;
  const code = (err.code ?? "").toUpperCase();
  const msg = (err.message ?? "").toLowerCase();
  return (
    code.includes("EMAIL_NOT_VERIFIED") ||
    code.includes("UNVERIFIED") ||
    msg.includes("verifikasi email") ||
    msg.includes("belum diverifikasi")
  );
}

export interface LoginViewProps {
  readonly initialTenantIdentity?: PublicTenantIdentityDTO | null;
}

function LoginViewInner({ initialTenantIdentity }: LoginViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isLoading } = useAuthApi();
  const { isOnline } = useNetworkStatus();

  const sessionExpired = searchParams.get("reason") === "session_expired";
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [retrySeconds, setRetrySeconds] = useState<number>(0);

  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRetrySeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retrySeconds]);

  const handleLogin = async (payload: LoginRequestDTO) => {
    setInlineError(null);
    setUnverifiedEmail(null);

    try {
      const result = await login(payload);
      showSuccessToast("Login berhasil. Mengalihkan ke dashboard...");

      const currentHost =
        typeof window !== "undefined" ? window.location.host : "";
      const redirect = resolvePostLoginTarget(
        result.user,
        searchParams.get("redirect"),
        currentHost,
      );

      if (redirect.isExternal && typeof window !== "undefined") {
        window.location.assign(redirect.target);
        return;
      }

      router.push(redirect.target);
      router.refresh();
    } catch (error) {
      const retryAfter = extractRetrySeconds(error);
      if (retryAfter !== null) {
        setRetrySeconds(retryAfter);
      }

      const message =
        error instanceof Error
          ? error.message
          : "Login gagal. Periksa kembali email dan kata sandi Anda.";
      setInlineError(message);

      if (isUnverifiedEmailError(error)) {
        setUnverifiedEmail(payload.identifier ?? payload.email ?? "");
      }

      showErrorToast(message);
    }
  };

  const isSubmitDisabled = !isOnline || retrySeconds > 0;
  const submitLabel =
    retrySeconds > 0 ? `Tunggu ${retrySeconds} detik...` : "Masuk ke Dashboard";

  return (
    <AuthShellCard
      activeTab="login"
      initialTenantIdentity={initialTenantIdentity}
    >
      <div className="space-y-4">
        {sessionExpired ? (
          <output
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900"
          >
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>Sesi Anda telah berakhir, silakan masuk kembali.</span>
          </output>
        ) : null}

        {!isOnline ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900"
          >
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Koneksi internet terputus. Sambungkan kembali perangkat Anda untuk
              masuk ke TakmirAmanah.
            </span>
          </div>
        ) : null}

        {retrySeconds > 0 ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950"
          >
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Terlalu banyak percobaan masuk. Coba lagi dalam{" "}
              <strong className="font-mono tabular-nums">{retrySeconds}</strong>{" "}
              detik.
            </span>
          </div>
        ) : null}

        {unverifiedEmail ? (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
          >
            <div className="flex items-start gap-2">
              <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Akun Anda belum menyelesaikan verifikasi email. Masukkan kode
                OTP untuk mengaktifkan akun.
              </span>
            </div>
            <Link
              href={`${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(unverifiedEmail)}`}
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 w-full border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
              >
                Verifikasi Email Sekarang
              </Button>
            </Link>
          </div>
        ) : inlineError && retrySeconds === 0 ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{inlineError}</span>
          </div>
        ) : null}

        <LoginFormView
          isLoading={isLoading}
          isDisabled={isSubmitDisabled}
          submitLabel={submitLabel}
          onSubmit={handleLogin}
        />

        <DemoAccessCard />
      </div>
    </AuthShellCard>
  );
}

export function LoginView(props: LoginViewProps) {
  return (
    <Suspense
      fallback={
        <AuthShellCard activeTab="login" showTenantBadge={false}>
          <div className="space-y-3">
            <Skeleton height={36} />
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        </AuthShellCard>
      }
    >
      <LoginViewInner {...props} />
    </Suspense>
  );
}
