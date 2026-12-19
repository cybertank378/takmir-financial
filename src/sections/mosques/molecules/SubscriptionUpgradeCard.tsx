"use client";

import { CheckCircle2, Crown } from "lucide-react";
import { useState } from "react";
import type { SubscriptionUpgradeRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { normalizePlanCode } from "@/shared-ui/components/FeatureGate";
import FormControl from "@/shared-ui/components/Form/FormControl";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField from "@/shared-ui/components/SelectField";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import TextAreaField from "@/shared-ui/components/TextAreaField";

export interface SubscriptionUpgradeCardProps {
  readonly currentPlan?: string | null;
  readonly subscriptionStatus?: string | null;
  readonly canRequestUpgrade?: boolean;
  readonly isSubmitting?: boolean;
  readonly onRequestUpgrade: (
    dto: SubscriptionUpgradeRequestDTO,
  ) => Promise<void>;
}

const TARGET_PLAN_OPTIONS = [
  {
    label: "PRO — Custom Domain, Rekonsiliasi Bank CSV, Ikrar Rutin",
    value: "PRO",
  },
  {
    label: "ENTERPRISE — Semua Fitur PRO + Pengurus DKM Tanpa Batas",
    value: "ENTERPRISE",
  },
];

export function SubscriptionUpgradeCard({
  currentPlan,
  subscriptionStatus,
  canRequestUpgrade = true,
  isSubmitting = false,
  onRequestUpgrade,
}: SubscriptionUpgradeCardProps) {
  const normalizedPlan = normalizePlanCode(currentPlan);
  const isActive = subscriptionStatus?.trim().toUpperCase() === "ACTIVE";
  const [modalOpen, setModalOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState<"PRO" | "ENTERPRISE">(
    normalizedPlan === "PRO" ? "ENTERPRISE" : "PRO",
  );
  const [notes, setNotes] = useState("");
  const [submittedPlan, setSubmittedPlan] = useState<string | null>(null);

  const handleConfirm = async () => {
    await onRequestUpgrade({
      targetPlan,
      notes: notes.trim() || undefined,
    });
    setSubmittedPlan(targetPlan);
    setNotes("");
    setModalOpen(false);
  };

  return (
    <section id="subscription-upgrade">
      <Card
        title="Paket Langganan Masjid & Ajukan Upgrade"
        subtitle="Kelola paket fitur manajemen keuangan ISAK 35 untuk ruang kerja masjid Anda."
        headerAction={
          <div className="flex items-center gap-2">
            <Badge variant="soft" color="primary">
              Paket {normalizedPlan}
            </Badge>
            <StatusPill
              label={isActive ? "Aktif" : "Belum Aktif"}
              tone={isActive ? "emerald" : "amber"}
            />
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                FREE
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Pembukuan ISAK 35 Dasar
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Subdomain gratis *.ltmnukotatangerang.com, jurnal, laporan
                Jumat, &amp; Layar TV 16:9.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <p className="text-xs font-bold tracking-wide text-[#065F46] uppercase">
                PRO
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Otomasi Keuangan Masjid
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Custom domain masjid, rekonsiliasi mutasi bank CSV, dan ikrar
                donasi rutin.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
              <p className="text-xs font-bold tracking-wide text-amber-800 uppercase">
                ENTERPRISE
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Masjid Agung &amp; Skala Besar
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Seluruh fitur PRO, pengurus DKM tanpa batas, dan pendampingan
                prioritas LTMNU.
              </p>
            </div>
          </div>

          {submittedPlan ? (
            <output
              aria-live="polite"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Pengajuan upgrade ke paket <strong>{submittedPlan}</strong>{" "}
                telah dikirim dan menunggu konfirmasi Admin Platform.
              </span>
            </output>
          ) : null}

          {canRequestUpgrade && normalizedPlan !== "ENTERPRISE" ? (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="filled"
                color="primary"
                leftIcon={<Crown className="h-4 w-4" />}
                onClick={() => setModalOpen(true)}
                className="min-h-11"
              >
                Ajukan Upgrade Paket
              </Button>
            </div>
          ) : null}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => {
          if (!isSubmitting) setModalOpen(false);
        }}
        title="Ajukan Upgrade Paket Langganan"
        subtitle="Pengajuan akan diteruskan kepada Admin Platform TakmirAmanah untuk aktivasi."
        size="sm"
      >
        <div className="space-y-4">
          <FormControl>
            <SelectField
              label="Pilih Paket Tujuan"
              value={targetPlan}
              onChange={(val) =>
                setTargetPlan(String(val) as "PRO" | "ENTERPRISE")
              }
              options={TARGET_PLAN_OPTIONS}
              disabled={isSubmitting}
            />
          </FormControl>

          <TextAreaField
            label="Catatan untuk Admin Platform (Opsional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Kami ingin mengaktifkan Custom Domain dan Rekonsiliasi Bank untuk tahun buku 2026."
            maxLength={300}
            maxLengthValue={300}
            showCounter
            disabled={isSubmitting}
          />

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              onClick={() => setModalOpen(false)}
              disabled={isSubmitting}
              className="min-h-11"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="filled"
              color="primary"
              loading={isSubmitting}
              leftIcon={<Crown className="h-4 w-4" />}
              onClick={() => void handleConfirm()}
              className="min-h-11"
            >
              Kirim Pengajuan Upgrade
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
