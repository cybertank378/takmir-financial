"use client";

import { Clock, QrCode, Wifi, WifiOff } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ApiResponse } from "@/core/types/ApiResponse";
import type { PublicTvSummaryDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";

export interface MosqueTvDisplayViewProps {
  readonly slug: string;
}

const REFRESH_INTERVAL_MS = 60_000;

export function MosqueTvDisplayView({ slug }: MosqueTvDisplayViewProps) {
  const [data, setData] = useState<PublicTvSummaryDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [clockText, setClockText] = useState("");

  const fetchTvSummary = useCallback(
    async (signal: AbortSignal) => {
      try {
        const response = await fetch(
          `/api/public/dashboard?slug=${encodeURIComponent(slug)}`,
          {
            method: "GET",
            signal,
            cache: "no-store",
          },
        );
        if (!response.ok) {
          throw new Error("Gagal memuat data TV");
        }
        const json = (await response.json()) as ApiResponse<PublicTvSummaryDTO>;
        if (!json.success) {
          throw new Error(json.message);
        }
        setData(json.data);
        setIsOffline(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setIsOffline(true);
      } finally {
        setIsLoading(false);
      }
    },
    [slug],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchTvSummary(controller.signal);

    const timer = setInterval(() => {
      const pollController = new AbortController();
      void fetchTvSummary(pollController.signal);
    }, REFRESH_INTERVAL_MS);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [fetchTvSummary]);

  useEffect(() => {
    const updateClock = () => {
      setClockText(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "Asia/Jakarta",
        }),
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const primaryCampaign = data?.activeCampaigns[0] ?? null;
  const latestFiveTransactions = (data?.recentTransactions ?? []).slice(0, 5);

  return (
    <div className="flex min-h-[100dvh] w-full flex-col justify-between bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#0F172A] p-6 text-white xl:p-10">
      {/* Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-400/20 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
            Layar Transparansi Keuangan Masjid • Standar ISAK 35
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white xl:text-4xl">
            {data?.mosqueName ?? slug}
          </h1>
          {data?.mosqueAddress ? (
            <p className="mt-1 text-sm text-emerald-100/80">
              {data.mosqueAddress}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold">
            {isOffline ? (
              <>
                <WifiOff className="h-4 w-4 text-amber-300" />
                <span className="text-amber-200">
                  Menunggu koneksi kembali...
                </span>
              </>
            ) : (
              <>
                <Wifi className="h-4 w-4 text-emerald-300" />
                <span className="text-emerald-100">Sinkron Otomatis 60d</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/40 px-4 py-2 font-mono text-lg font-bold tabular-nums text-emerald-200 xl:text-2xl">
            <Clock className="h-5 w-5 text-emerald-300" />
            <span>{clockText || "--:--:--"} WIB</span>
          </div>
        </div>
      </header>

      {/* Main 3-Column 16:9 Grid */}
      <main className="my-6 grid flex-1 grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Column 1: Saldo per Dana ISAK 35 */}
        <section className="flex flex-col gap-5 xl:col-span-5">
          {isLoading && !data ? (
            <Card className="space-y-4 border-white/10 bg-white/10 p-6">
              <Skeleton height={64} />
              <Skeleton height={64} />
            </Card>
          ) : (
            <>
              <Card className="border-emerald-300/30 bg-emerald-950/60 p-6 text-white shadow-xl">
                <p className="text-sm font-semibold uppercase tracking-wider text-emerald-300">
                  Dana Tidak Terikat (Operasional)
                </p>
                <p className="mt-2 font-mono text-5xl font-extrabold leading-none tabular-nums text-white xl:text-[56px]">
                  {data?.formattedUnrestrictedBalance ?? "Rp 0"}
                </p>
              </Card>

              <Card className="border-amber-300/30 bg-amber-950/40 p-6 text-white shadow-xl">
                <p className="text-sm font-semibold uppercase tracking-wider text-amber-300">
                  Dana Terikat (Pembangunan / Zakat / Yatim)
                </p>
                <p className="mt-2 font-mono text-5xl font-extrabold leading-none tabular-nums text-amber-100 xl:text-[56px]">
                  {data?.formattedRestrictedBalance ?? "Rp 0"}
                </p>
              </Card>

              <div className="grid grid-cols-2 gap-4">
                <Card className="border-white/15 bg-white/10 p-4 text-white">
                  <p className="text-xs uppercase tracking-wider text-emerald-200">
                    Pemasukan Pekan Ini
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-300">
                    {data?.formattedWeeklyIncome ?? "Rp 0"}
                  </p>
                </Card>
                <Card className="border-white/15 bg-white/10 p-4 text-white">
                  <p className="text-xs uppercase tracking-wider text-rose-200">
                    Pengeluaran Pekan Ini
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-300">
                    {data?.formattedWeeklyExpense ?? "Rp 0"}
                  </p>
                </Card>
              </div>
            </>
          )}
        </section>

        {/* Column 2: 5 Transaksi Terakhir */}
        <section className="xl:col-span-4">
          <Card className="flex h-full flex-col border-white/15 bg-slate-950/50 p-6 text-white">
            <h2 className="mb-4 border-b border-white/10 pb-3 text-lg font-bold tracking-wide text-emerald-200">
              5 Transaksi Terakhir
            </h2>

            {isLoading && !data ? (
              <div className="space-y-3">
                <Skeleton height={48} />
                <Skeleton height={48} />
                <Skeleton height={48} />
              </div>
            ) : latestFiveTransactions.length === 0 ? (
              <p className="my-auto text-center text-sm text-slate-300">
                Belum ada mutasi kas terbaru pada pekan ini.
              </p>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-3">
                {latestFiveTransactions.map((tx, index) => (
                  <div
                    key={`${tx.date}-${tx.description}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {tx.description}
                      </p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-300">
                        {tx.date} • {tx.fundName}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={
                          tx.type === "INCOME"
                            ? "font-mono text-base font-bold tabular-nums text-emerald-300"
                            : "font-mono text-base font-bold tabular-nums text-rose-300"
                        }
                      >
                        {tx.type === "INCOME" ? "+" : "-"}
                        {tx.formattedAmount}
                      </span>
                      <StatusPill
                        tone={tx.type === "INCOME" ? "emerald" : "red"}
                        label={tx.type === "INCOME" ? "Masuk" : "Keluar"}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        {/* Column 3: QRIS Donasi Masjid (280x280px) */}
        <section className="xl:col-span-3">
          <Card className="flex h-full flex-col items-center justify-between border-emerald-300/30 bg-white/10 p-6 text-center text-white">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
                Scan Infak &amp; Sedekah
              </p>
              <h2 className="text-lg font-bold text-white">
                {primaryCampaign?.title ?? "QRIS Donasi Masjid"}
              </h2>
            </div>

            <div className="my-4 flex h-[280px] w-[280px] flex-col items-center justify-center rounded-2xl bg-white p-5 text-slate-900 shadow-2xl">
              <QrCode className="h-48 w-48 text-slate-900" />
              <p className="mt-2 font-mono text-xs font-bold tracking-wider text-emerald-800">
                QRIS RESMI MASJID
              </p>
            </div>

            <div className="space-y-1 text-xs text-emerald-100/80">
              <p className="font-semibold text-white">
                {data?.mosqueName ?? slug}
              </p>
              <p className="font-mono tabular-nums">
                Pembaruan terakhir:{" "}
                {data?.updatedAt
                  ? new Date(data.updatedAt).toLocaleString("id-ID", {
                      timeZone: "Asia/Jakarta",
                    })
                  : "—"}
              </p>
            </div>
          </Card>
        </section>
      </main>

      {/* Footer Ticker */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-400/20 pt-4 text-xs text-emerald-200/80">
        <span>
          Total Keseluruhan Kas Masjid:{" "}
          <strong className="font-mono text-sm font-bold tabular-nums text-white">
            {data?.formattedTotalBalance ?? "Rp 0"}
          </strong>
        </span>
        <span>MasjidFin • Transparansi Akuntabel Berbasis ISAK 35</span>
      </footer>
    </div>
  );
}
