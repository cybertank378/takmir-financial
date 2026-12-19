"use client";

import {
  Activity,
  Container,
  Cpu,
  Database,
  Play,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Square,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ApiResponse } from "@/core/types/ApiResponse";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { Modal } from "@/shared-ui/components/Modal";
import Skeleton from "@/shared-ui/components/Skeleton";
import {
  StatusPill,
  type StatusPillTone,
} from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export type ContainerControlAction = "start" | "stop" | "restart";
export type NormalizedServiceStatus =
  | "HEALTHY"
  | "STOPPED"
  | "DEGRADED"
  | "DOWN";

export interface ServiceMetric {
  readonly id: string;
  readonly name: string;
  readonly containerName: string | null;
  readonly port: string;
  readonly status: NormalizedServiceStatus;
  readonly containerState: string;
  readonly uptime: string;
  readonly latencyMs: number;
  readonly controllable: boolean;
  readonly protectedReason: string | null;
}

interface RawServicePayload {
  id?: string;
  service?: string;
  name?: string;
  containerName?: string | null;
  container_name?: string | null;
  port?: string | number;
  status?: string;
  containerState?: string;
  container_state?: string;
  lifecycle_state?: string;
  uptime?: string;
  uptime_percent?: string;
  latencyMs?: number;
  latency_ms?: number;
  controllable?: boolean;
  protectedReason?: string | null;
  protected_reason?: string | null;
}

interface RawSystemHealthPayload {
  overallStatus?: string;
  overall_status?: string;
  checkedAt?: string;
  checked_at?: string;
  healthyCount?: number;
  healthy_count?: number;
  totalCount?: number;
  total_count?: number;
  averageLatencyMs?: number;
  average_latency_ms?: number;
  dockerConnected?: boolean;
  docker_connected?: boolean;
  rlsStatus?: string;
  rls_status?: string;
  services?: readonly RawServicePayload[];
}

export interface NormalizedSystemHealth {
  readonly checkedAt: string | null;
  readonly healthyCount: number;
  readonly totalCount: number;
  readonly averageLatencyMs: number;
  readonly dockerConnected: boolean;
  readonly rlsStatus: string;
  readonly services: readonly ServiceMetric[];
}

function normalizeStatus(
  status?: string,
  containerState?: string,
): NormalizedServiceStatus {
  const s = (status ?? "").trim().toUpperCase();
  const c = (containerState ?? "").trim().toLowerCase();

  if (s === "HEALTHY" || s === "OK" || s === "UP") return "HEALTHY";
  if (s === "STOPPED" || c === "exited" || c === "stopped" || c === "created") {
    return "STOPPED";
  }
  if (s === "DEGRADED" || c === "restarting" || c === "paused") {
    return "DEGRADED";
  }
  if (s === "DOWN" || s === "UNHEALTHY" || c === "dead") return "DOWN";
  return "DEGRADED";
}

export function normalizeHealthPayload(
  payload: RawSystemHealthPayload,
): NormalizedSystemHealth {
  const services: ServiceMetric[] = (payload.services ?? []).map((svc, idx) => {
    const resolvedName =
      svc.name?.trim() ||
      svc.service?.trim() ||
      svc.id?.trim() ||
      `Layanan #${idx + 1}`;
    const resolvedId =
      svc.id?.trim() ||
      svc.service?.trim() ||
      `${resolvedName.toLowerCase().replace(/\s+/g, "-")}-${idx}`;
    const resolvedPort =
      typeof svc.port === "number" ? `:${svc.port}` : svc.port?.trim() || "-";
    const containerState =
      svc.containerState ??
      svc.container_state ??
      svc.lifecycle_state ??
      "unknown";
    const status = normalizeStatus(svc.status, containerState);

    return {
      id: resolvedId,
      name: resolvedName,
      containerName: svc.containerName ?? svc.container_name ?? null,
      port: resolvedPort,
      status,
      containerState,
      uptime: svc.uptime ?? svc.uptime_percent ?? "-",
      latencyMs: Math.max(0, Math.round(svc.latencyMs ?? svc.latency_ms ?? 0)),
      controllable: Boolean(svc.controllable),
      protectedReason: svc.protectedReason ?? svc.protected_reason ?? null,
    };
  });

  const computedHealthy = services.filter((s) => s.status === "HEALTHY").length;
  const healthyCount =
    payload.healthyCount ?? payload.healthy_count ?? computedHealthy;
  const totalCount =
    payload.totalCount ?? payload.total_count ?? services.length;
  const computedAvgLatency =
    services.length > 0
      ? Math.round(
          services.reduce((sum, item) => sum + item.latencyMs, 0) /
            services.length,
        )
      : 0;
  const averageLatencyMs = Math.max(
    0,
    Math.round(
      payload.averageLatencyMs ??
        payload.average_latency_ms ??
        computedAvgLatency,
    ),
  );

  return {
    checkedAt: payload.checkedAt ?? payload.checked_at ?? null,
    healthyCount,
    totalCount,
    averageLatencyMs,
    dockerConnected: Boolean(
      payload.dockerConnected ?? payload.docker_connected ?? false,
    ),
    rlsStatus: payload.rlsStatus ?? payload.rls_status ?? "ACTIVE",
    services,
  };
}

function getStatusPillProps(status: NormalizedServiceStatus): {
  label: string;
  tone: StatusPillTone;
} {
  switch (status) {
    case "HEALTHY":
      return { label: "Running · Sehat", tone: "emerald" };
    case "STOPPED":
      return { label: "Stopped", tone: "red" };
    case "DEGRADED":
      return { label: "Degraded", tone: "amber" };
    case "DOWN":
      return { label: "Down", tone: "red" };
  }
}

export function MonitoringView() {
  const { isOnline } = useNetworkStatus();
  const [health, setHealth] = useState<NormalizedSystemHealth>({
    checkedAt: null,
    healthyCount: 0,
    totalCount: 0,
    averageLatencyMs: 0,
    dockerConnected: false,
    rlsStatus: "ACTIVE",
    services: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyServiceId, setBusyServiceId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    readonly service: ServiceMetric;
    readonly action: "stop" | "restart";
  } | null>(null);

  const loadHealth = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      setLoadError(null);
      const res = await fetch("/api/monitoring/health", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) {
        throw new Error("Gagal mengambil metrik kesehatan sistem");
      }
      const json = (await res.json()) as ApiResponse<RawSystemHealthPayload>;
      if (json.success && json.data) {
        const normalized = normalizeHealthPayload(json.data);
        setHealth(normalized);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("takmir:system-health-updated", {
              detail: {
                healthyCount: normalized.healthyCount,
                totalCount: normalized.totalCount,
              },
            }),
          );
        }
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke layanan Monitoring API Gateway.",
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth(false);
  }, [loadHealth]);

  const executeContainerAction = useCallback(
    async (service: ServiceMetric, action: ContainerControlAction) => {
      setBusyServiceId(service.id);
      setPendingAction(null);

      try {
        const res = await fetch(
          `/api/monitoring/services/${encodeURIComponent(service.id)}/${action}`,
          {
            method: "POST",
            credentials: "same-origin",
          },
        );
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          message?: string;
          error?: { message?: string };
        } | null;

        if (!res.ok || json?.success === false) {
          throw new Error(
            json?.error?.message ??
              json?.message ??
              `Gagal menjalankan aksi ${action.toUpperCase()} pada ${service.name}.`,
          );
        }

        showSuccessToast(
          json?.message ??
            `Aksi ${action.toUpperCase()} untuk ${service.name} berhasil dieksekusi.`,
        );
        await loadHealth(true);
      } catch (err) {
        showErrorToast(
          err instanceof Error
            ? err.message
            : `Gagal mengontrol container ${service.name}.`,
        );
      } finally {
        setBusyServiceId(null);
      }
    },
    [loadHealth],
  );

  const {
    services,
    healthyCount,
    totalCount,
    averageLatencyMs,
    dockerConnected,
    checkedAt,
  } = health;
  const allHealthy = totalCount > 0 && healthyCount === totalCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Monitoring Sistem &amp; Microservices
            </h1>
            <Badge
              color={dockerConnected ? "success" : "warning"}
              variant="soft"
            >
              <span className="inline-flex items-center gap-1">
                <Container className="h-3.5 w-3.5" />
                {dockerConnected
                  ? "Docker Socket Aktif"
                  : "Docker Socket Nonaktif"}
              </span>
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Status kesehatan, uptime, latensi, dan kontrol container layanan
            inti TakmirAmanah secara real-time.
            {checkedAt ? (
              <span className="ml-1 font-mono text-xs text-slate-400 tabular-nums">
                (Update:{" "}
                {new Date(checkedAt).toLocaleTimeString("id-ID", {
                  timeZone: "Asia/Jakarta",
                })}
                )
              </span>
            ) : null}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="sm"
          loading={isRefreshing}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadHealth(true)}
          className="min-h-11 self-start sm:self-auto"
        >
          Perbarui Status
        </Button>
      </div>

      <section
        aria-label="Ringkasan Kesehatan Sistem"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <DashboardKpiCard
          label="Layanan Sehat"
          value={`${healthyCount}/${totalCount}`}
          badgeText={allHealthy ? "Semua Normal" : "Perlu Perhatian"}
          badgeColor={allHealthy ? "success" : "warning"}
          icon={Activity}
        />
        <DashboardKpiCard
          label="Rata-rata Latensi"
          value={`${averageLatencyMs} ms`}
          badgeText="Gateway & Core Services"
          badgeColor="primary"
          icon={Cpu}
        />
        <DashboardKpiCard
          label="Isolasi Database"
          value="PostgreSQL RLS"
          badgeText="Multi-Tenant Aktif"
          badgeColor="info"
          icon={Database}
        />
      </section>

      <Card
        title="Daftar Layanan Microservices"
        subtitle="Dipantau langsung melalui endpoint kesehatan API Gateway & Docker Engine."
      >
        {isLoading && services.length === 0 ? (
          <div className="space-y-2.5">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            title={
              loadError
                ? "Gagal Memuat Metrik Layanan"
                : "Belum ada metrik layanan tersedia"
            }
            description={
              loadError ??
              "Klik Perbarui Status untuk memeriksa kesehatan API Gateway dan microservices."
            }
            action={
              <Button
                type="button"
                variant="outline"
                color="secondary"
                size="sm"
                leftIcon={<RefreshCw className="h-4 w-4" />}
                onClick={() => void loadHealth(true)}
                className="min-h-11"
              >
                Coba Muat Ulang
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Layanan &amp; Container</TableHeaderCell>
                  <TableHeaderCell>Port</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Uptime
                  </TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Latensi
                  </TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Kontrol Container
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {services.map((svc) => {
                  const pill = getStatusPillProps(svc.status);
                  const isBusy = busyServiceId === svc.id;
                  const isStopped =
                    svc.status === "STOPPED" || svc.status === "DOWN";

                  return (
                    <TableRow key={svc.id}>
                      <TableCell>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {svc.name}
                          </p>
                          {svc.containerName ? (
                            <p className="font-mono text-[11px] text-slate-400">
                              {svc.containerName}
                            </p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">
                        {svc.port}
                      </TableCell>
                      <TableCell>
                        <StatusPill label={pill.label} tone={pill.tone} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-slate-700 tabular-nums">
                        {svc.uptime}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {svc.latencyMs} ms
                      </TableCell>
                      <TableCell className="text-right">
                        {!svc.controllable ? (
                          <div
                            className="inline-flex justify-end"
                            title={svc.protectedReason ?? undefined}
                          >
                            <Badge color="secondary" variant="soft">
                              <span className="inline-flex items-center gap-1">
                                <ShieldCheck className="h-3 w-3" />
                                Inti Terlindungi
                              </span>
                            </Badge>
                          </div>
                        ) : isStopped ? (
                          <div className="inline-flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="filled"
                              color="primary"
                              size="sm"
                              loading={isBusy}
                              disabled={!isOnline || busyServiceId !== null}
                              leftIcon={<Play className="h-3.5 w-3.5" />}
                              onClick={() =>
                                void executeContainerAction(svc, "start")
                              }
                            >
                              Start
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              color="secondary"
                              size="sm"
                              loading={isBusy}
                              disabled={!isOnline || busyServiceId !== null}
                              leftIcon={<RotateCw className="h-3.5 w-3.5" />}
                              onClick={() =>
                                setPendingAction({
                                  service: svc,
                                  action: "restart",
                                })
                              }
                            >
                              Restart
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              color="error"
                              size="sm"
                              loading={isBusy}
                              disabled={!isOnline || busyServiceId !== null}
                              leftIcon={<Square className="h-3.5 w-3.5" />}
                              onClick={() =>
                                setPendingAction({
                                  service: svc,
                                  action: "stop",
                                })
                              }
                            >
                              Stop
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <Modal
        open={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        title={
          pendingAction?.action === "stop"
            ? "Konfirmasi Hentikan Container"
            : "Konfirmasi Restart Container"
        }
      >
        {pendingAction ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Anda akan menjalankan aksi{" "}
              <span className="font-bold text-slate-900 uppercase">
                {pendingAction.action}
              </span>{" "}
              pada layanan{" "}
              <span className="font-semibold text-slate-900">
                {pendingAction.service.name}
              </span>
              {pendingAction.service.containerName ? (
                <>
                  {" "}
                  (
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                    {pendingAction.service.containerName}
                  </code>
                  )
                </>
              ) : null}
              .
            </p>
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {pendingAction.action === "stop"
                ? "Menghentikan container ini akan menonaktifkan sementara fitur terkait hingga layanan dijalankan kembali."
                : "Me-restart container akan memutus koneksi aktif sesaat selama proses inisialisasi ulang layanan."}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                color="secondary"
                onClick={() => setPendingAction(null)}
                className="min-h-11"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="filled"
                color={pendingAction.action === "stop" ? "error" : "primary"}
                disabled={!isOnline}
                onClick={() =>
                  void executeContainerAction(
                    pendingAction.service,
                    pendingAction.action,
                  )
                }
                className="min-h-11"
              >
                {pendingAction.action === "stop"
                  ? "Ya, Hentikan Container"
                  : "Ya, Restart Container"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
