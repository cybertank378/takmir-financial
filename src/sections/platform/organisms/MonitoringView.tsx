"use client";

import { Activity, Cpu, Database, RefreshCw } from "lucide-react";
import { useState } from "react";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";

interface ServiceMetric {
  readonly name: string;
  readonly port: string;
  readonly status: "healthy" | "degraded";
  readonly uptime: string;
  readonly latencyMs: number;
}

const INITIAL_SERVICES: readonly ServiceMetric[] = [
  {
    name: "API Gateway",
    port: ":2000",
    status: "healthy",
    uptime: "99.98%",
    latencyMs: 14,
  },
  {
    name: "Tenant & IAM",
    port: ":2001",
    status: "healthy",
    uptime: "99.96%",
    latencyMs: 19,
  },
  {
    name: "Ledger",
    port: ":2002",
    status: "healthy",
    uptime: "99.99%",
    latencyMs: 22,
  },
  {
    name: "Donation",
    port: ":2003",
    status: "healthy",
    uptime: "99.95%",
    latencyMs: 26,
  },
  {
    name: "Reporting",
    port: ":2004",
    status: "healthy",
    uptime: "99.94%",
    latencyMs: 31,
  },
  {
    name: "Audit & Notif",
    port: ":2005",
    status: "healthy",
    uptime: "99.92%",
    latencyMs: 18,
  },
  {
    name: "NATS JetStream",
    port: ":4222",
    status: "healthy",
    uptime: "100.00%",
    latencyMs: 4,
  },
  {
    name: "PostgreSQL RLS",
    port: ":6432",
    status: "healthy",
    uptime: "99.99%",
    latencyMs: 7,
  },
];

export function MonitoringView() {
  const [services, setServices] =
    useState<readonly ServiceMetric[]>(INITIAL_SERVICES);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const healthyCount = services.filter((s) => s.status === "healthy").length;
  const avgLatency = Math.round(
    services.reduce((sum, s) => sum + s.latencyMs, 0) / services.length,
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setServices((prev) => [...prev]);
      setIsRefreshing(false);
    }, 300);
  };

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <DashboardKpiCard
          label="Layanan Sehat"
          value={`${healthyCount}/${services.length}`}
          badgeText="Semua Operasional"
          badgeColor="success"
          icon={Activity}
          tone="emerald"
        />
        <DashboardKpiCard
          label="Rata-rata Latensi"
          value={`${avgLatency} ms`}
          badgeText="SLA < 100 ms"
          badgeColor="primary"
          icon={Cpu}
        />
        <DashboardKpiCard
          label="Isolasi Database"
          value="RLS Aktif"
          badgeText="PostgreSQL + PgBouncer"
          badgeColor="info"
          icon={Database}
        />
      </section>

      <Card
        title="Kesehatan Real-Time Microservices"
        subtitle="Pemantauan ketersediaan, port internal, uptime, dan latensi layanan takmir-fund."
        headerAction={
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={isRefreshing}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={handleRefresh}
            className="min-h-11"
          >
            Refresh Metrik
          </Button>
        }
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Layanan</TableHeaderCell>
                <TableHeaderCell>Port</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Uptime</TableHeaderCell>
                <TableHeaderCell className="text-right">
                  Latensi
                </TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {services.map((svc) => (
                <TableRow key={svc.name}>
                  <TableCell className="font-semibold text-slate-900">
                    {svc.name}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-500">
                    {svc.port}
                  </TableCell>
                  <TableCell>
                    <StatusPill
                      label={svc.status === "healthy" ? "Normal" : "Terganggu"}
                      tone={svc.status === "healthy" ? "emerald" : "red"}
                    />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-[#065F46]">
                    {svc.uptime}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-slate-700">
                    {svc.latencyMs} ms
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
