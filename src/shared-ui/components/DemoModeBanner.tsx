"use client";

import { Check, LogOut, Repeat2, ShieldCheck, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DEFAULT_DEMO_PERSONAS,
  getDemoRoleLabel,
} from "@/modules/auth/domain/constants/demoPersonas";
import type { DemoPersonaKey } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { ROUTES } from "@/shared/constants/routes";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import { Modal } from "@/shared-ui/components/Modal";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface DemoModeBannerProps {
  readonly isDemo?: boolean;
  readonly accountName?: string | null;
  readonly role?: string;
}

export function DemoModeBanner({
  isDemo = false,
  accountName,
  role = "",
}: DemoModeBannerProps) {
  const router = useRouter();
  const { loginWithDemoPersona, logout } = useAuthApi();
  const { isOnline } = useNetworkStatus();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switchingPersona, setSwitchingPersona] =
    useState<DemoPersonaKey | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  if (!isDemo) {
    return null;
  }

  const normalizedRole = role.trim().toUpperCase();
  const roleLabel = getDemoRoleLabel(normalizedRole);
  const displayName = accountName?.trim() || "Akun Demo";

  const platformPersonas = DEFAULT_DEMO_PERSONAS.filter(
    (item) => item.workspace === "PLATFORM",
  );
  const tenantPersonas = DEFAULT_DEMO_PERSONAS.filter(
    (item) => item.workspace === "TENANT",
  );

  const handleSwitchPersona = async (
    persona: DemoPersonaKey,
    label: string,
  ) => {
    if (!isOnline || switchingPersona !== null) {
      return;
    }

    setSwitchingPersona(persona);
    try {
      await loginWithDemoPersona(persona);
      setSwitcherOpen(false);
      showSuccessToast(`Berhasil beralih ke peran demo ${label}`);
      router.push(ROUTES.DASHBOARD);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengganti peran demo. Coba lagi.";
      showErrorToast(message);
    } finally {
      setSwitchingPersona(null);
    }
  };

  const handleExitDemo = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      showSuccessToast("Keluar dari mode demo.");
      router.replace(ROUTES.LOGIN);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal keluar dari mode demo.";
      showErrorToast(message);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      <output
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/90 bg-gradient-to-r from-emerald-50 via-amber-50/80 to-emerald-50 px-3 py-2 text-xs text-slate-800 sm:px-4 md:px-6 print:hidden"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge variant="soft" color="warning">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              Mode Demo
            </span>
          </Badge>
          <p className="truncate font-medium text-slate-800">
            Mode Demo Aktif:{" "}
            <strong className="font-semibold text-slate-950">
              {displayName}
            </strong>{" "}
            <span>({roleLabel})</span> · Data bersifat simulasi
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            color="primary"
            size="sm"
            disabled={!isOnline}
            leftIcon={<Repeat2 className="h-3.5 w-3.5" />}
            onClick={() => setSwitcherOpen(true)}
            className="min-h-9 bg-white text-xs"
          >
            Ganti Peran Demo
          </Button>
          <Button
            type="button"
            variant="ghost"
            color="secondary"
            size="sm"
            loading={loggingOut}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            onClick={() => void handleExitDemo()}
            className="min-h-9 text-xs text-slate-700 hover:bg-amber-100/70"
          >
            Keluar Demo
          </Button>
        </div>
      </output>

      <Modal
        open={switcherOpen}
        onClose={() => {
          if (switchingPersona === null) {
            setSwitcherOpen(false);
          }
        }}
        title="Ganti Peran Demo Instan"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Pindah peran dalam 1 klik untuk melihat perbedaan dashboard, menu
            sidebar, dan hak akses RBAC tanpa perlu kembali ke halaman login.
          </p>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
              <ShieldCheck className="h-3.5 w-3.5 text-[#065F46]" />
              <span>Workspace Platform (Non-Masjid)</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {platformPersonas.map((item) => {
                const isCurrent = item.role === normalizedRole;
                const isBusy = switchingPersona === item.persona;
                return (
                  <Button
                    key={item.persona}
                    type="button"
                    variant={isCurrent ? "filled" : "outline"}
                    color={isCurrent ? "primary" : "secondary"}
                    size="sm"
                    fullWidth
                    loading={isBusy}
                    disabled={!isOnline || switchingPersona !== null}
                    rightIcon={
                      isCurrent ? <Check className="h-4 w-4" /> : undefined
                    }
                    onClick={() =>
                      void handleSwitchPersona(item.persona, item.label)
                    }
                    className="min-h-11 justify-between"
                  >
                    {item.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
              <MasjidIcon className="h-3.5 w-3.5 text-[#065F46]" />
              <span>Otonom Masjid Agung Al-Ikhlas (ISAK 35)</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {tenantPersonas.map((item) => {
                const isCurrent = item.role === normalizedRole;
                const isBusy = switchingPersona === item.persona;
                return (
                  <Button
                    key={item.persona}
                    type="button"
                    variant={isCurrent ? "filled" : "outline"}
                    color="primary"
                    size="sm"
                    fullWidth
                    loading={isBusy}
                    disabled={!isOnline || switchingPersona !== null}
                    rightIcon={
                      isCurrent ? <Check className="h-4 w-4" /> : undefined
                    }
                    onClick={() =>
                      void handleSwitchPersona(item.persona, item.label)
                    }
                    className="min-h-11 justify-between"
                  >
                    {item.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
