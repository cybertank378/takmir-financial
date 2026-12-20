"use client";

import {
  CheckCircle2,
  CreditCard,
  Layers,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  MosqueResponseDTO,
  SubscriptionUpgradeItemDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { normalizePlanCode } from "@/shared-ui/components/FeatureGate";
import FormControl from "@/shared-ui/components/Form/FormControl";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import TextAreaField from "@/shared-ui/components/TextAreaField";
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

const PLAN_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "Semua Paket" },
  { value: "FREE", label: "FREE" },
  { value: "PRO", label: "PRO" },
  { value: "ENTERPRISE", label: "ENTERPRISE" },
];

interface PlanMatrixRow {
  readonly code: "FREE" | "PRO" | "ENTERPRISE";
  readonly badgeColor: "secondary" | "primary" | "success";
  readonly target: string;
  readonly usersQuota: string;
  readonly domain: string;
  readonly reconciliation: string;
  readonly pledges: string;
}

const SAAS_PLAN_MATRIX: readonly PlanMatrixRow[] = [
  {
    code: "FREE",
    badgeColor: "secondary",
    target: "Musholla / Masjid Rintisan",
    usersQuota: "Maks. 3 Pengurus",
    domain: "Subdomain *.ltmnukotatangerang.com",
    reconciliation: "Tidak Termasuk",
    pledges: "Tidak Termasuk",
  },
  {
    code: "PRO",
    badgeColor: "primary",
    target: "Masjid Jami / DKM Aktif",
    usersQuota: "Maks. 15 Pengurus",
    domain: "Subdomain + Custom Domain SSL",
    reconciliation: "CSV Mutasi & Auto-Match",
    pledges: "Ikrar Donatur & Kwitansi Digital",
  },
  {
    code: "ENTERPRISE",
    badgeColor: "success",
    target: "Masjid Raya / Yayasan Multi-Unit",
    usersQuota: "Pengurus Tanpa Batas",
    domain: "Custom Domain Prioritas + SLA",
    reconciliation: "CSV Mutasi & Auto-Match",
    pledges: "Ikrar Donatur & Ringkasan Tahunan",
  },
];

const SUBSCRIPTION_PLAN_OPTIONS: readonly SelectOption[] = [
  { value: "FREE", label: "FREE — Dasar ISAK 35 (Maks. 3 Pengurus)" },
  {
    value: "PRO",
    label: "PRO — Custom Domain, CSV, Ikrar (Maks. 15 Pengurus)",
  },
  {
    value: "ENTERPRISE",
    label: "ENTERPRISE — Tanpa Batas Pengurus & Prioritas",
  },
];

const SUBSCRIPTION_STATUS_OPTIONS: readonly SelectOption[] = [
  { value: "ACTIVE", label: "ACTIVE (Aktif)" },
  { value: "TRIAL", label: "TRIAL (Masa Percobaan)" },
  { value: "PAST_DUE", label: "PAST_DUE (Menunggu Pembayaran)" },
  { value: "CANCELED", label: "CANCELED (Dibatalkan)" },
];

export function BillingView() {
  const {
    paginateAll,
    listSubscriptionUpgrades,
    reviewSubscriptionUpgrade,
    updateTenantSubscription,
    isLoading,
  } = useMosqueApi();
  const [tenants, setTenants] = useState<readonly MosqueResponseDTO[]>([]);
  const [upgrades, setUpgrades] = useState<
    readonly SubscriptionUpgradeItemDTO[]
  >([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("ALL");

  const [reviewTarget, setReviewTarget] = useState<{
    item: SubscriptionUpgradeItemDTO;
    action: "APPROVE" | "REJECT";
  } | null>(null);
  const [reviewReason, setReviewReason] = useState("");

  const [editTenant, setEditTenant] = useState<MosqueResponseDTO | null>(null);
  const [editPlanCode, setEditPlanCode] = useState<
    "FREE" | "PRO" | "ENTERPRISE"
  >("FREE");
  const [editSubStatus, setEditSubStatus] = useState<
    "ACTIVE" | "TRIAL" | "PAST_DUE" | "CANCELED"
  >("ACTIVE");

  const loadTenants = useCallback(async () => {
    setIsInitializing(true);
    try {
      const [res, upgradeItems] = await Promise.all([
        paginateAll({ page: 1, limit: 100 }),
        listSubscriptionUpgrades().catch(() => []),
      ]);
      setTenants(res.items);
      setUpgrades(upgradeItems);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memuat data langganan tenant.";
      showErrorToast(message);
    } finally {
      setIsInitializing(false);
    }
  }, [listSubscriptionUpgrades, paginateAll]);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants]);

  const pendingUpgrades = useMemo(
    () => upgrades.filter((u) => u.status.toUpperCase() === "PENDING"),
    [upgrades],
  );

  const handleConfirmReview = async () => {
    if (!reviewTarget) return;
    try {
      await reviewSubscriptionUpgrade(reviewTarget.item.id, {
        action: reviewTarget.action,
        reason: reviewReason.trim() || undefined,
      });
      showSuccessToast(
        reviewTarget.action === "APPROVE"
          ? `Upgrade ${reviewTarget.item.mosqueName} ke ${reviewTarget.item.targetPlan} disetujui.`
          : `Pengajuan upgrade ${reviewTarget.item.mosqueName} ditolak.`,
      );
      setReviewTarget(null);
      setReviewReason("");
      await loadTenants();
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal memproses review pengajuan upgrade.",
      );
    }
  };

  const openEditPlanModal = (tenant: MosqueResponseDTO) => {
    setEditTenant(tenant);
    setEditPlanCode(normalizePlanCode(tenant.planCode));
    const upperStatus = tenant.subscriptionStatus?.toUpperCase();
    setEditSubStatus(
      upperStatus === "TRIAL" ||
        upperStatus === "PAST_DUE" ||
        upperStatus === "CANCELED"
        ? upperStatus
        : "ACTIVE",
    );
  };

  const handleConfirmUpdatePlan = async () => {
    if (!editTenant) return;
    try {
      await updateTenantSubscription(editTenant.id, {
        planCode: editPlanCode,
        subscriptionStatus: editSubStatus,
      });
      showSuccessToast(
        `Paket langganan ${editTenant.name} diperbarui ke ${editPlanCode}.`,
      );
      setEditTenant(null);
      await loadTenants();
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Gagal memperbarui paket langganan tenant.",
      );
    }
  };

  const counts = useMemo(() => {
    let free = 0;
    let pro = 0;
    let enterprise = 0;
    for (const t of tenants) {
      const plan = t.planCode.toUpperCase();
      if (plan.includes("ENTERPRISE")) enterprise += 1;
      else if (plan.includes("PRO")) pro += 1;
      else free += 1;
    }
    return { free, pro, enterprise };
  }, [tenants]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenants.filter((t) => {
      const plan = t.planCode.toUpperCase();
      const matchesPlan =
        planFilter === "ALL" || plan.includes(planFilter.toUpperCase());
      const matchesSearch =
        q.length === 0 ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q);
      return matchesPlan && matchesSearch;
    });
  }, [planFilter, searchQuery, tenants]);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <DashboardKpiCard
          label="Paket FREE"
          value={counts.free}
          badgeText="Tier Dasar"
          badgeColor="secondary"
          icon={Layers}
        />
        <DashboardKpiCard
          label="Paket PRO"
          value={counts.pro}
          badgeText="Tier Menengah"
          badgeColor="primary"
          icon={CreditCard}
        />
        <DashboardKpiCard
          label="Paket ENTERPRISE"
          value={counts.enterprise}
          badgeText="Custom Domain & SLA"
          badgeColor="success"
          icon={Sparkles}
          tone="emerald"
        />
      </section>

      <Card
        title="Daftar Paket & Fitur SaaS TakmirAmanah"
        subtitle="Matriks hak akses fitur per tier paket langganan untuk seluruh tenant masjid & musholla."
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Paket</TableHeaderCell>
                <TableHeaderCell>Segmen Masjid</TableHeaderCell>
                <TableHeaderCell>Kuota Pengurus</TableHeaderCell>
                <TableHeaderCell>Domain Portal</TableHeaderCell>
                <TableHeaderCell>Rekonsiliasi Bank</TableHeaderCell>
                <TableHeaderCell>Ikrar &amp; Kwitansi</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {SAAS_PLAN_MATRIX.map((plan) => (
                <TableRow key={plan.code}>
                  <TableCell className="whitespace-nowrap">
                    <Badge color={plan.badgeColor} variant="soft">
                      {plan.code}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm font-medium text-slate-900">
                    {plan.target}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-700">
                    {plan.usersQuota}
                  </TableCell>
                  <TableCell className="text-xs text-slate-700">
                    {plan.domain}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-700">
                    {plan.reconciliation}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-700">
                    {plan.pledges}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card
        title="Antrean Pengajuan Upgrade Paket"
        subtitle="Setujui atau tolak permintaan peningkatan paket langganan dari Ketua DKM."
        headerAction={
          <Badge
            color={pendingUpgrades.length > 0 ? "warning" : "secondary"}
            variant="soft"
          >
            {pendingUpgrades.length} Menunggu Review
          </Badge>
        }
      >
        {pendingUpgrades.length === 0 ? (
          <EmptyState
            title="Tidak ada antrean pengajuan upgrade"
            description="Seluruh permintaan upgrade paket dari pengurus masjid telah diproses."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Masjid / Musholla</TableHeaderCell>
                  <TableHeaderCell>Paket Saat Ini</TableHeaderCell>
                  <TableHeaderCell>Paket Tujuan</TableHeaderCell>
                  <TableHeaderCell>Catatan DKM</TableHeaderCell>
                  <TableHeaderCell className="text-right">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingUpgrades.map((reqItem) => (
                  <TableRow key={reqItem.id}>
                    <TableCell className="font-semibold text-slate-900">
                      {reqItem.mosqueName}
                    </TableCell>
                    <TableCell>
                      <Badge color="secondary" variant="soft">
                        {reqItem.currentPlan}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge color="primary" variant="soft">
                        {reqItem.targetPlan}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs text-xs text-slate-600">
                      {reqItem.notes || "-"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="filled"
                          color="primary"
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          onClick={() =>
                            setReviewTarget({
                              item: reqItem,
                              action: "APPROVE",
                            })
                          }
                          className="min-h-9"
                        >
                          Setujui Upgrade
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          color="error"
                          leftIcon={<XCircle className="h-3.5 w-3.5" />}
                          onClick={() =>
                            setReviewTarget({
                              item: reqItem,
                              action: "REJECT",
                            })
                          }
                          className="min-h-9"
                        >
                          Tolak
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <Card
        title="Status Langganan per Tenant"
        subtitle="Daftar paket SaaS dan status aktivasi billing masjid/musholla."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              aria-label="Cari tenant billing"
              placeholder="Cari nama masjid atau subdomain..."
              leftIcon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <SelectField
              aria-label="Filter paket langganan"
              options={PLAN_OPTIONS}
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
            />
          </div>

          {isInitializing ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton height={44} />
              <Skeleton height={44} />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Data langganan tidak ditemukan"
              description="Coba ubah filter paket atau kata kunci pencarian."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Masjid / Musholla</TableHeaderCell>
                    <TableHeaderCell>Paket SaaS</TableHeaderCell>
                    <TableHeaderCell>Status Langganan</TableHeaderCell>
                    <TableHeaderCell>Status Tenant</TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      Aksi
                    </TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filtered.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell>
                        <p className="font-semibold text-slate-900">
                          {tenant.name}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {tenant.slug}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge color="secondary" variant="soft">
                          {tenant.planCode}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          label={
                            tenant.subscriptionStatus === "ACTIVE"
                              ? "Langganan Aktif"
                              : tenant.subscriptionStatus === "TRIAL"
                                ? "Trial"
                                : tenant.subscriptionStatus || "Nonaktif"
                          }
                          tone={
                            tenant.subscriptionStatus === "ACTIVE"
                              ? "emerald"
                              : tenant.subscriptionStatus === "TRIAL"
                                ? "amber"
                                : "slate"
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          label={
                            tenant.status === "ACTIVE"
                              ? "Aktif"
                              : tenant.status === "PENDING"
                                ? "Menunggu Verifikasi"
                                : "Ditangguhkan"
                          }
                          tone={
                            tenant.status === "ACTIVE"
                              ? "emerald"
                              : tenant.status === "PENDING"
                                ? "amber"
                                : "red"
                          }
                        />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          color="primary"
                          onClick={() => openEditPlanModal(tenant)}
                          className="min-h-9"
                        >
                          Ubah Paket
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Card>

      {/* Modal Konfirmasi Review Upgrade */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => {
          setReviewTarget(null);
          setReviewReason("");
        }}
        onSubmit={() => void handleConfirmReview()}
        title={
          reviewTarget?.action === "APPROVE"
            ? "Setujui Upgrade Paket Tenant"
            : "Tolak Pengajuan Upgrade Paket"
        }
        subtitle={
          reviewTarget
            ? `${reviewTarget.item.mosqueName} (${reviewTarget.item.currentPlan} → ${reviewTarget.item.targetPlan})`
            : undefined
        }
        submitText={
          reviewTarget?.action === "APPROVE"
            ? "Ya, Setujui Upgrade"
            : "Ya, Tolak Pengajuan"
        }
        cancelText="Batal"
        submitColor={reviewTarget?.action === "APPROVE" ? "primary" : "error"}
        submitLoading={isLoading}
        size="sm"
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-700">
            {reviewTarget?.action === "APPROVE"
              ? `Paket langganan ${reviewTarget.item.mosqueName} akan langsung ditingkatkan ke ${reviewTarget.item.targetPlan}.`
              : `Pengajuan upgrade dari ${reviewTarget?.item.mosqueName} akan ditolak.`}
          </p>
          <TextAreaField
            label="Catatan / Alasan (Opsional)"
            value={reviewReason}
            onChange={(e) => setReviewReason(e.target.value)}
            placeholder="Tambahkan catatan untuk pengurus masjid..."
            maxLength={300}
            maxLengthValue={300}
            showCounter
          />
        </div>
      </Modal>

      {/* Modal Ubah Paket & Status Langganan Tenant */}
      <Modal
        open={Boolean(editTenant)}
        onClose={() => setEditTenant(null)}
        onSubmit={() => void handleConfirmUpdatePlan()}
        title="Ubah Paket & Status Langganan"
        subtitle={editTenant?.name}
        submitText="Simpan Perubahan Paket"
        cancelText="Batal"
        submitColor="primary"
        submitLoading={isLoading}
        size="sm"
      >
        <div className="space-y-4">
          <FormControl>
            <SelectField
              label="Paket Langganan SaaS"
              options={SUBSCRIPTION_PLAN_OPTIONS}
              value={editPlanCode}
              onChange={(e) =>
                setEditPlanCode(e.target.value as "FREE" | "PRO" | "ENTERPRISE")
              }
            />
          </FormControl>
          <FormControl>
            <SelectField
              label="Status Langganan"
              options={SUBSCRIPTION_STATUS_OPTIONS}
              value={editSubStatus}
              onChange={(e) =>
                setEditSubStatus(
                  e.target.value as
                    | "ACTIVE"
                    | "TRIAL"
                    | "PAST_DUE"
                    | "CANCELED",
                )
              }
            />
          </FormControl>
        </div>
      </Modal>
    </div>
  );
}
