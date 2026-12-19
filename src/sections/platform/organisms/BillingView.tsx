"use client";

import { CreditCard, Layers, Search, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import Badge from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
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
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast } from "@/shared-ui/components/Toast";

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

export function BillingView() {
  const { paginateAll } = useMosqueApi();
  const [tenants, setTenants] = useState<readonly MosqueResponseDTO[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("ALL");

  const loadTenants = useCallback(async () => {
    setIsInitializing(true);
    try {
      const res = await paginateAll({ page: 1, limit: 100 });
      setTenants(res.items);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memuat data langganan tenant.";
      showErrorToast(message);
    } finally {
      setIsInitializing(false);
    }
  }, [paginateAll]);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants]);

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
                              : "Nonaktif"
                          }
                          tone={
                            tenant.subscriptionStatus === "ACTIVE"
                              ? "emerald"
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
