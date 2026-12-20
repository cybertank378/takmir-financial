"use client";

import { ArrowRight, Check, CheckCircle2, Crown, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { SubscriptionUpgradeRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { SubscriptionUpgradeItemDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import {
  normalizePlanCode,
  type SaaSPlanCode,
} from "@/shared-ui/components/FeatureGate";
import { Modal } from "@/shared-ui/components/Modal";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import TextAreaField from "@/shared-ui/components/TextAreaField";

export interface SubscriptionUpgradeCardProps {
  readonly currentPlan?: string | null;
  readonly subscriptionStatus?: string | null;
  readonly pendingUpgrade?: SubscriptionUpgradeItemDTO | null;
  readonly canRequestUpgrade?: boolean;
  readonly isSubmitting?: boolean;
  readonly onRequestUpgrade: (
    dto: SubscriptionUpgradeRequestDTO,
  ) => Promise<void>;
}

type UpgradeTargetPlan = Exclude<SaaSPlanCode, "FREE">;

interface PlanCatalogItem {
  readonly code: SaaSPlanCode;
  readonly rank: number;
  readonly title: string;
  readonly shortSummary: string;
  readonly highlights: readonly string[];
}

const PLAN_RANK: Readonly<Record<SaaSPlanCode, number>> = {
  FREE: 1,
  PRO: 2,
  ENTERPRISE: 3,
};

const PLAN_CATALOG: readonly PlanCatalogItem[] = [
  {
    code: "FREE",
    rank: 1,
    title: "Pembukuan ISAK 35 Dasar",
    shortSummary:
      "Subdomain resmi *.ltmnukotatangerang.com, jurnal ISAK 35, laporan Jumat, & Layar TV 16:9.",
    highlights: [
      "Subdomain gratis *.ltmnukotatangerang.com",
      "Jurnal Pemasukan, Pengeluaran, & Pindah Buku",
      "Laporan Kas Jumat, ISAK 35, & Layar TV 16:9",
    ],
  },
  {
    code: "PRO",
    rank: 2,
    title: "Otomasi Keuangan Masjid",
    shortSummary:
      "Custom domain masjid, rekonsiliasi mutasi bank CSV, serta ikrar donasi rutin jamaah.",
    highlights: [
      "Seluruh fitur paket FREE",
      "Custom Domain resmi milik masjid (SSL)",
      "Rekonsiliasi Mutasi Bank CSV & Ikrar Donasi Rutin",
    ],
  },
  {
    code: "ENTERPRISE",
    rank: 3,
    title: "Masjid Agung & Skala Besar",
    shortSummary:
      "Seluruh fitur PRO, kuota pengurus DKM tanpa batas, dan pendampingan prioritas LTMNU.",
    highlights: [
      "Seluruh fitur paket PRO",
      "Anggota pengurus DKM & operator tanpa batas",
      "Pendampingan audit & dukungan prioritas LTMNU",
    ],
  },
];

function resolveDefaultTargetPlan(current: SaaSPlanCode): UpgradeTargetPlan {
  return current === "PRO" ? "ENTERPRISE" : "PRO";
}

export function SubscriptionUpgradeCard({
  currentPlan,
  subscriptionStatus,
  pendingUpgrade = null,
  canRequestUpgrade = true,
  isSubmitting = false,
  onRequestUpgrade,
}: SubscriptionUpgradeCardProps) {
  const normalizedCurrentPlan = normalizePlanCode(currentPlan);
  const currentRank = PLAN_RANK[normalizedCurrentPlan];
  const currentPlanMeta =
    PLAN_CATALOG.find((item) => item.code === normalizedCurrentPlan) ??
    PLAN_CATALOG[0];

  const isSubscriptionActive =
    normalizedCurrentPlan === "FREE" ||
    subscriptionStatus?.trim().toUpperCase() === "ACTIVE";
  const isHighestPlan = normalizedCurrentPlan === "ENTERPRISE";

  const [modalOpen, setModalOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState<UpgradeTargetPlan>(() =>
    resolveDefaultTargetPlan(normalizedCurrentPlan),
  );
  const [notes, setNotes] = useState("");
  const [submittedPlan, setSubmittedPlan] = useState<UpgradeTargetPlan | null>(
    null,
  );

  // Sinkronkan pilihan target otomatis jika paket aktif masjid berubah
  useEffect(() => {
    setTargetPlan(resolveDefaultTargetPlan(normalizedCurrentPlan));
  }, [normalizedCurrentPlan]);

  const handleOpenModal = () => {
    setTargetPlan(resolveDefaultTargetPlan(normalizedCurrentPlan));
    setModalOpen(true);
  };

  const handleConfirm = async () => {
    if (isHighestPlan || PLAN_RANK[targetPlan] <= currentRank) {
      return;
    }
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
      {/* Compact Current Plan Strip (Minim Scrolling di Halaman Utama) */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Paket Saat Ini:
              </span>
              <Badge variant="filled" color="primary">
                {normalizedCurrentPlan} — {currentPlanMeta.title}
              </Badge>
              <StatusPill
                label={
                  isSubscriptionActive
                    ? "Sedang Digunakan"
                    : "Menunggu Aktivasi"
                }
                tone={isSubscriptionActive ? "emerald" : "amber"}
              />
            </div>
            <p className="text-xs text-slate-600">
              {currentPlanMeta.shortSummary}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isHighestPlan ? (
              <Button
                type="button"
                variant="outline"
                color="secondary"
                size="sm"
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={handleOpenModal}
                className="min-h-10"
              >
                Lihat Detail Paket Aktif
              </Button>
            ) : canRequestUpgrade ? (
              <Button
                type="button"
                variant="filled"
                color="primary"
                size="sm"
                leftIcon={<Crown className="h-4 w-4" />}
                onClick={handleOpenModal}
                className="min-h-10"
              >
                {normalizedCurrentPlan === "PRO"
                  ? "Upgrade ke ENTERPRISE"
                  : "Bandingkan & Upgrade Paket"}
              </Button>
            ) : null}
          </div>
        </div>

        {pendingUpgrade || submittedPlan ? (
          <output
            aria-live="polite"
            className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Menunggu Persetujuan Upgrade ke{" "}
              <strong>{pendingUpgrade?.targetPlan ?? submittedPlan}</strong>{" "}
              (dari paket <strong>{normalizedCurrentPlan}</strong>).
            </span>
          </output>
        ) : null}
      </Card>

      {/* Modal Perbandingan & Pemilihan Paket dengan Penanda Paket Saat Ini */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!isSubmitting) setModalOpen(false);
        }}
        title={
          isHighestPlan
            ? "Detail Paket Langganan Masjid"
            : "Pilih Paket Upgrade TakmirAmanah"
        }
        subtitle="Bandingkan paket yang sedang digunakan masjid Anda saat ini dengan paket tujuan."
        size="lg"
      >
        <div className="space-y-4">
          {/* Bar Ringkasan Transisi: Paket Saat Ini -> Paket Tujuan */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-600">
                Paket digunakan saat ini:
              </span>
              <Badge variant="soft" color="success">
                {normalizedCurrentPlan} (Aktif)
              </Badge>
            </div>

            {!isHighestPlan ? (
              <div className="flex items-center gap-2">
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium text-slate-600">
                  Tujuan upgrade:
                </span>
                <Badge variant="filled" color="primary">
                  {targetPlan}
                </Badge>
              </div>
            ) : (
              <Badge variant="soft" color="primary">
                Paket Tertinggi Aktif
              </Badge>
            )}
          </div>

          {/* 3 Kartu Paket (Menandai Paket Saat Ini vs Opsi Upgrade) */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {PLAN_CATALOG.map((plan) => {
              const isCurrent = plan.code === normalizedCurrentPlan;
              const isIncludedLower = plan.rank < currentRank;
              const isUpgradeOption = plan.rank > currentRank;
              const isSelectedTarget =
                isUpgradeOption && targetPlan === plan.code;

              return (
                <div
                  key={plan.code}
                  data-testid={`plan-card-${plan.code}`}
                  data-current-plan={isCurrent ? "true" : "false"}
                  className={[
                    "flex flex-col justify-between rounded-xl border p-4 transition-all",
                    isCurrent
                      ? "border-emerald-300 bg-emerald-50/60 ring-1 ring-emerald-200"
                      : isSelectedTarget
                        ? "border-[#059669] bg-white shadow-sm ring-2 ring-[#059669]"
                        : isIncludedLower
                          ? "border-slate-200 bg-slate-50/60 opacity-75"
                          : "border-slate-200 bg-white hover:border-emerald-300",
                  ].join(" ")}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono text-xs font-extrabold tracking-wider text-slate-900 uppercase">
                        {plan.code}
                      </span>

                      {isCurrent ? (
                        <Badge variant="filled" color="success">
                          Sedang Digunakan
                        </Badge>
                      ) : isSelectedTarget ? (
                        <Badge variant="soft" color="primary">
                          Dipilih
                        </Badge>
                      ) : isIncludedLower ? (
                        <Badge variant="soft" color="secondary">
                          Sudah Termasuk
                        </Badge>
                      ) : null}
                    </div>

                    <p className="text-sm font-bold text-slate-900">
                      {plan.title}
                    </p>

                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {plan.highlights.map((feat) => (
                        <li key={feat} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-2">
                    {isCurrent ? (
                      <Button
                        type="button"
                        variant="outline"
                        color="primary"
                        size="sm"
                        fullWidth
                        disabled
                        className="min-h-10"
                      >
                        Paket Saat Ini
                      </Button>
                    ) : isIncludedLower ? (
                      <Button
                        type="button"
                        variant="ghost"
                        color="secondary"
                        size="sm"
                        fullWidth
                        disabled
                        className="min-h-10"
                      >
                        Termasuk di {normalizedCurrentPlan}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant={isSelectedTarget ? "filled" : "outline"}
                        color="primary"
                        size="sm"
                        fullWidth
                        disabled={isSubmitting || !canRequestUpgrade}
                        onClick={() =>
                          setTargetPlan(plan.code as UpgradeTargetPlan)
                        }
                        className="min-h-10"
                      >
                        {isSelectedTarget
                          ? `Tujuan: ${plan.code}`
                          : `Pilih ${plan.code}`}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {!isHighestPlan && canRequestUpgrade ? (
            <TextAreaField
              label="Catatan untuk Admin Platform (Opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Kami ingin mengaktifkan Custom Domain dan Rekonsiliasi Bank untuk tahun buku berjalan."
              maxLength={300}
              maxLengthValue={300}
              showCounter
              disabled={isSubmitting}
            />
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              onClick={() => setModalOpen(false)}
              disabled={isSubmitting}
              className="min-h-11"
            >
              {isHighestPlan ? "Tutup" : "Batal"}
            </Button>

            {!isHighestPlan && canRequestUpgrade ? (
              <Button
                type="button"
                variant="filled"
                color="primary"
                loading={isSubmitting}
                leftIcon={<Crown className="h-4 w-4" />}
                onClick={() => void handleConfirm()}
                className="min-h-11"
              >
                Ajukan Upgrade ke {targetPlan}
              </Button>
            ) : null}
          </div>
        </div>
      </Modal>
    </section>
  );
}
