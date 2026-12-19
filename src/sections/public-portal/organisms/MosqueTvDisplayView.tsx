"use client";

import {
  Clock,
  MapPin,
  Radio,
  TrendingDown,
  TrendingUp,
  Wallet,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ApiResponse } from "@/core/types/ApiResponse";
import type { PublicTvSummaryDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { NextPrayerCalculator } from "@/modules/public-portal/domain/services/NextPrayerCalculator";
import { PrayerScheduleBar } from "@/sections/public-portal/molecules/PrayerScheduleBar";
import { Badge } from "@/shared-ui/components/Badge";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";

export interface MosqueTvDisplayViewProps {
  readonly slug: string;
}

const REFRESH_INTERVAL_MS = 60_000;

function formatClockAndDate(date: Date, timeZone: string) {
  const clockText = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone,
  }).format(date);

  const fullDateText = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(date);

  return { clockText, fullDateText };
}

function formatShortDate(isoOrDate?: string | null): string {
  if (!isoOrDate) return "-";
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export function MosqueTvDisplayView({ slug }: MosqueTvDisplayViewProps) {
  const [data, setData] = useState<PublicTvSummaryDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [now, setNow] = useState<Date | null>(null);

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
    setNow(new Date());
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fallbackSchedule = useMemo(
    () => NextPrayerCalculator.buildFallbackSchedule(),
    [],
  );
  const prayerTimes = data?.prayerTimes ?? fallbackSchedule.prayerTimes;
  const hijriDate = data?.hijriDate ?? fallbackSchedule.hijriDate;

  const nextPrayer = useMemo(() => {
    if (!now) {
      return {
        currentPrayerKey: "subuh" as const,
        currentPrayerLabel: "Subuh",
        nextPrayerKey: "subuh" as const,
        nextPrayerLabel: "Subuh",
        nextPrayerTime: prayerTimes.subuh || "--:--",
        remainingSeconds: 0,
        countdown: "--:--:--",
        signedCountdown: "--:--:--",
        isNextDay: false,
      };
    }
    return NextPrayerCalculator.calculate(prayerTimes, now);
  }, [prayerTimes, now]);

  const timeDisplay = useMemo(() => {
    if (!now) {
      return { clockText: "--:--:--", fullDateText: "" };
    }
    return formatClockAndDate(now, prayerTimes.timezone || "Asia/Jakarta");
  }, [now, prayerTimes.timezone]);

  const latestTransactions = (data?.recentTransactions ?? []).slice(0, 4);
  const mosqueTitle = (data?.mosqueName ?? slug).toUpperCase();
  const updateDateText = formatShortDate(
    data?.updatedAt ?? data?.gregorianDate,
  );

  return (
    <div
      className="flex min-h-[100dvh] w-full flex-col justify-between bg-[#080E1A] text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
      }}
    >
      {/* Main Content Container */}
      <div className="flex flex-1 flex-col justify-between gap-5 px-6 pt-6 pb-5 xl:px-10 xl:pt-8 xl:pb-6">
        {/* 1. Top Header Bar */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-2xl font-extrabold tracking-wide text-[#10B981] xl:text-4xl">
                {mosqueTitle}
              </h1>
              {hijriDate?.isRamadan ? (
                <Badge variant="soft" color="warning">
                  Ramadan Hari ke-{hijriDate.ramadanDay}
                </Badge>
              ) : null}
            </div>
            <p className="flex items-center gap-1.5 text-sm text-slate-400 xl:text-base">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-500/80" />
              <span className="truncate">
                {data?.mosqueAddress ?? "Portal Transparansi Masjid ISAK 35"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <StatusPill
              label={`Menuju ${nextPrayer.nextPrayerLabel} • ${nextPrayer.signedCountdown}`}
              tone="amber"
            />

            <div
              className={
                isOffline
                  ? "flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-950/50 px-3.5 py-1.5 text-xs font-semibold text-amber-300"
                  : "flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-950/60 px-3.5 py-1.5 text-xs font-semibold text-emerald-300"
              }
            >
              {isOffline ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>Terputus</span>
                </>
              ) : (
                <>
                  <Radio className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Terhubung</span>
                </>
              )}
            </div>

            <div className="text-right">
              <p className="font-mono text-3xl leading-none font-extrabold tracking-wider text-white tabular-nums xl:text-5xl">
                {timeDisplay.clockText}{" "}
                <span className="text-base font-bold text-emerald-400 xl:text-xl">
                  WIB
                </span>
              </p>
              <p className="mt-1.5 text-xs text-slate-300 xl:text-sm">
                {timeDisplay.fullDateText}
                {hijriDate?.formatted ? ` • ${hijriDate.formatted}` : ""}
              </p>
            </div>
          </div>
        </header>

        {/* 2. Middle 2-Column Hero Grid */}
        <main className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 xl:gap-6">
          {/* Left Card: Waktu Sholat Berikutnya */}
          <section className="flex flex-col justify-between rounded-2xl border-2 border-emerald-400/70 bg-gradient-to-br from-[#0A2C23] via-[#0B2223] to-[#0C1726] p-6 shadow-2xl shadow-emerald-950/50 lg:col-span-5 xl:p-8">
            <div className="flex items-center justify-between gap-2 text-xs font-bold tracking-widest text-slate-200 uppercase xl:text-sm">
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-400" />
                <span>WAKTU SHOLAT BERIKUTNYA</span>
              </span>
              <span className="font-mono text-emerald-300 tabular-nums">
                {nextPrayer.nextPrayerTime}
              </span>
            </div>

            <div className="my-6 flex flex-col items-center justify-center text-center">
              <h2 className="text-5xl font-extrabold tracking-tight text-white xl:text-7xl">
                {nextPrayer.nextPrayerLabel}
              </h2>
              <p className="mt-2 text-sm text-slate-300 xl:text-base">
                {nextPrayer.isNextDay
                  ? "Menjelang waktu sholat esok hari"
                  : "Menjelang waktu adzan"}
              </p>

              <div className="mt-6 rounded-2xl border border-amber-500/35 bg-[#1B1D1B]/80 px-8 py-3.5 shadow-inner">
                <p className="font-mono text-4xl font-extrabold tracking-wider text-[#F59E0B] tabular-nums xl:text-5xl">
                  {nextPrayer.signedCountdown}
                </p>
              </div>
            </div>

            <p className="text-center text-xs text-slate-400 xl:text-sm">
              Jadwal sholat dihitung otomatis berdasarkan koordinat lokal
              masjid.
            </p>
          </section>

          {/* Right Card: Laporan Kas & Keuangan Masjid */}
          <section className="flex flex-col justify-between rounded-2xl border border-slate-700/60 bg-[#0E1729]/90 p-6 shadow-2xl lg:col-span-7 xl:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-slate-200 uppercase xl:text-sm">
                <Wallet className="h-4 w-4 text-emerald-400" />
                <span>LAPORAN KAS &amp; KEUANGAN MASJID</span>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums xl:text-sm">
                Update: {updateDateText}
              </span>
            </div>

            {isLoading && !data ? (
              <div className="my-6 space-y-4">
                <Skeleton height={56} />
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton height={72} />
                  <Skeleton height={72} />
                </div>
                <Skeleton height={96} />
              </div>
            ) : (
              <div className="my-5 flex flex-1 flex-col justify-between gap-5">
                {/* Saldo Utama */}
                <div>
                  <p className="text-xs text-slate-400 xl:text-sm">
                    Saldo Kas Masjid Saat Ini
                  </p>
                  <p className="mt-1 font-mono text-4xl leading-none font-extrabold tracking-tight text-[#10B981] tabular-nums xl:text-6xl">
                    {data?.formattedTotalBalance ?? "Rp 0"}
                  </p>
                </div>

                {/* 2 Kartu Pemasukan & Pengeluaran Pekan Ini */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="flex items-center gap-3.5 rounded-xl border border-slate-700/60 bg-[#131F36]/90 px-4 py-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">
                        Pemasukan Pekan Ini
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xl font-bold text-white tabular-nums xl:text-2xl">
                        {data?.formattedWeeklyIncome ?? "Rp 0"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 rounded-xl border border-slate-700/60 bg-[#131F36]/90 px-4 py-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                      <TrendingDown className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">
                        Pengeluaran Pekan Ini
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xl font-bold text-white tabular-nums xl:text-2xl">
                        {data?.formattedWeeklyExpense ?? "Rp 0"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Mutasi Transaksi Terakhir (Grid 2 Kolom) */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-300 xl:text-sm">
                    Mutasi Transaksi Terakhir
                  </p>
                  {latestTransactions.length === 0 ? (
                    <div className="rounded-xl border border-slate-700/50 bg-[#131F36]/60 px-4 py-3 text-xs text-slate-400">
                      Belum ada mutasi kas tercatat pada pekan ini.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {latestTransactions.map((tx, index) => (
                        <div
                          key={`${tx.date}-${tx.description}-${index}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/50 bg-[#131F36]/80 px-4 py-2.5"
                        >
                          <span className="truncate text-xs font-medium text-slate-200 xl:text-sm">
                            {tx.description}
                          </span>
                          <span
                            className={
                              tx.type === "INCOME"
                                ? "shrink-0 font-mono text-xs font-bold text-[#10B981] tabular-nums xl:text-sm"
                                : "shrink-0 font-mono text-xs font-bold text-rose-400 tabular-nums xl:text-sm"
                            }
                          >
                            {tx.type === "INCOME" ? "+" : "-"}
                            {tx.formattedAmount}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </main>

        {/* 3. Full-Width 7-Slot Kemenag RI Prayer Schedule Bar */}
        <PrayerScheduleBar
          prayerTimes={prayerTimes}
          nextPrayerKey={nextPrayer.nextPrayerKey}
        />
      </div>

      {/* 4. Bottom Announcement Strip */}
      <footer className="w-full bg-[#065F46] px-6 py-2.5 text-center text-xs font-medium text-emerald-50 xl:text-sm">
        Luruskan dan rapatkan shaf sebelum sholat dimulai • Mohon senyapkan nada
        dering ponsel Anda • TakmirAmanah • Amanah, Otonom, &amp; Transparan
        Berbasis ISAK 35
      </footer>
    </div>
  );
}
