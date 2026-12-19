"use client";

import { Info, ShieldCheck, Sparkles, UserCheck, WifiOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEFAULT_DEMO_PERSONAS } from "@/modules/auth/domain/constants/demoPersonas";
import type { DemoPersonaKey } from "@/modules/auth/domain/dto/AuthRequestDTO";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { ROUTES } from "@/shared/constants/routes";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import { Modal } from "@/shared-ui/components/Modal";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface DemoAccessCardProps {
  readonly enabled?: boolean;
  readonly onSuccessRedirect?: () => void;
}

export function DemoAccessCard({
  enabled = process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED === "true",
  onSuccessRedirect,
}: DemoAccessCardProps) {
  const router = useRouter();
  const { loginWithDemoPersona } = useAuthApi();
  const { isOnline } = useNetworkStatus();
  const [activePersona, setActivePersona] = useState<DemoPersonaKey | null>(
    null,
  );
  const [infoOpen, setInfoOpen] = useState(false);

  if (!enabled) {
    return null;
  }

  const platformPersonas = DEFAULT_DEMO_PERSONAS.filter(
    (item) => item.workspace === "PLATFORM",
  );
  const tenantPersonas = DEFAULT_DEMO_PERSONAS.filter(
    (item) => item.workspace === "TENANT",
  );

  const handleSelectPersona = async (
    persona: DemoPersonaKey,
    label: string,
  ) => {
    if (!isOnline || activePersona !== null) {
      return;
    }

    setActivePersona(persona);
    try {
      await loginWithDemoPersona(persona);
      showSuccessToast(
        `Masuk sebagai demo ${label}. Mengalihkan ke dashboard...`,
      );
      if (onSuccessRedirect) {
        onSuccessRedirect();
      } else {
        router.push(ROUTES.DASHBOARD);
        router.refresh();
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memulai sesi demo. Coba beberapa saat lagi.";
      showErrorToast(message);
    } finally {
      setActivePersona(null);
    }
  };

  return (
    <Card className="border-emerald-200/80 bg-emerald-50/40 !p-4">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="soft" color="success">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Mode Simulasi
                </span>
              </Badge>
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              Akses Demo Instan (Tanpa Kata Sandi)
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Pilih peran untuk mencoba alur kerja sesuai hak akses RBAC.
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            color="secondary"
            size="sm"
            iconOnly
            aria-label="Informasi peran demo"
            leftIcon={Info}
            onClick={() => setInfoOpen(true)}
            className="min-h-11 min-w-11 shrink-0"
          />
        </div>

        {!isOnline ? (
          <output
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>Koneksi offline. Sambungkan internet untuk akses demo.</span>
          </output>
        ) : null}

        {/* Kelompok 1: Workspace Platform */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-[#065F46]" />
            <span>Workspace Platform (Non-Masjid)</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {platformPersonas.map((item) => {
              const isBusy = activePersona === item.persona;
              return (
                <Button
                  key={item.persona}
                  type="button"
                  variant="outline"
                  color="secondary"
                  size="sm"
                  fullWidth
                  loading={isBusy}
                  disabled={!isOnline || activePersona !== null}
                  onClick={() =>
                    void handleSelectPersona(item.persona, item.label)
                  }
                  className="min-h-11 justify-start border-slate-200 bg-white text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/70"
                >
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Kelompok 2: Otonom Masjid Agung Al-Ikhlas */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
            <MasjidIcon className="h-3.5 w-3.5 text-[#065F46]" />
            <span>Otonom Masjid Agung Al-Ikhlas (ISAK 35)</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {tenantPersonas.map((item) => {
              const isBusy = activePersona === item.persona;
              return (
                <Button
                  key={item.persona}
                  type="button"
                  variant="outline"
                  color="primary"
                  size="sm"
                  fullWidth
                  loading={isBusy}
                  disabled={!isOnline || activePersona !== null}
                  onClick={() =>
                    void handleSelectPersona(item.persona, item.label)
                  }
                  className="min-h-11 justify-start bg-white"
                >
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      <Modal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Daftar Peran Demo TakmirAmanah"
        size="md"
      >
        <div className="space-y-3 text-sm text-slate-600">
          <p>
            Seluruh sesi demo memakai data simulasi terisolasi sehingga aman
            untuk eksplorasi tanpa memengaruhi data masjid produksi.
          </p>
          <div className="space-y-2">
            {DEFAULT_DEMO_PERSONAS.map((item) => (
              <div
                key={item.persona}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
              >
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#065F46]" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {item.label}
                    </span>
                    <Badge
                      variant="soft"
                      color={item.workspace === "PLATFORM" ? "info" : "success"}
                    >
                      {item.workspace === "PLATFORM"
                        ? "Platform"
                        : "Otonom Masjid"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="filled"
              color="primary"
              size="sm"
              onClick={() => setInfoOpen(false)}
              className="min-h-11"
            >
              Mengerti
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
