"use client";

import { Calendar, Clock, MapPin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ApiResponse } from "@/core/types/ApiResponse";
import type {
  HijriDateDTO,
  PrayerTimesDTO,
  PublicPrayerScheduleResponseDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import {
  NextPrayerCalculator,
  type PrayerSlotKey,
} from "@/modules/public-portal/domain/services/NextPrayerCalculator";
import { Badge } from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";
import { StatusPill } from "@/shared-ui/components/StatusPill";

export interface CompactPrayerWidgetProps {
  readonly slug?: string | null;
  readonly locationLabel?: string | null;
  readonly prayerTimes?: PrayerTimesDTO | null;
  readonly hijriDate?: HijriDateDTO | null;
}

export function CompactPrayerWidget({
  slug,
  locationLabel,
  prayerTimes: initialPrayerTimes,
  hijriDate: initialHijriDate,
}: CompactPrayerWidgetProps) {
  const fallback = useMemo(
    () => NextPrayerCalculator.buildFallbackSchedule(),
    [],
  );
  const [fetched, setFetched] =
    useState<PublicPrayerScheduleResponseDTO | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (initialPrayerTimes) {
      return;
    }

    let active = true;
    const qs = slug ? `?slug=${encodeURIComponent(slug)}` : "";
    const load = async () => {
      try {
        const res = await fetch(`/api/public/prayer-times${qs}`, {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const json =
          (await res.json()) as ApiResponse<PublicPrayerScheduleResponseDTO>;
        if (active && json.success && json.data) {
          setFetched(json.data);
        }
      } catch {
        // Fallback lokal tetap tampil tenang
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [initialPrayerTimes, slug]);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const prayerTimes =
    initialPrayerTimes ?? fetched?.prayerTimes ?? fallback.prayerTimes;
  const hijriDate =
    initialHijriDate ?? fetched?.hijriDate ?? fallback.hijriDate;

  const nextPrayer = useMemo(
    () => NextPrayerCalculator.calculate(prayerTimes, now ?? new Date()),
    [prayerTimes, now],
  );

  const slots: readonly {
    readonly key: PrayerSlotKey;
    readonly label: string;
    readonly time: string;
  }[] = [
    { key: "imsak", label: "Imsak", time: prayerTimes.imsak },
    { key: "subuh", label: "Subuh", time: prayerTimes.subuh },
    { key: "dzuhur", label: "Dzuhur", time: prayerTimes.dzuhur },
    { key: "ashar", label: "Ashar", time: prayerTimes.ashar },
    { key: "maghrib", label: "Maghrib", time: prayerTimes.maghrib },
    { key: "isya", label: "Isya", time: prayerTimes.isya },
  ];

  const resolvedLocation =
    locationLabel?.trim() || prayerTimes.regionName || "Kota Tangerang";

  return (
    <Card className="border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 via-white to-slate-50/70 !p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Hijri Date, Location, Next Prayer Countdown */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="soft" color="success">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {hijriDate.formatted}
            </span>
          </Badge>
          {hijriDate.isRamadan ? (
            <Badge variant="soft" color="warning">
              Ramadan Hari ke-{hijriDate.ramadanDay}
            </Badge>
          ) : null}
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-[#059669]" />
            {resolvedLocation}
          </span>
          <StatusPill
            label={`Menuju ${nextPrayer.nextPrayerLabel} • ${nextPrayer.signedCountdown}`}
            tone="emerald"
          />
        </div>

        {/* Right: 6 Compact Prayer Times */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {slots.map((slot) => {
            const isNext = slot.key === nextPrayer.nextPrayerKey;
            return (
              <div
                key={slot.key}
                className={
                  isNext
                    ? "flex flex-col items-center rounded-xl border border-emerald-400 bg-emerald-600 px-2.5 py-1.5 text-center text-white shadow-2xs"
                    : "flex flex-col items-center rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-center text-slate-700"
                }
              >
                <span
                  className={
                    isNext
                      ? "inline-flex items-center gap-1 text-[10px] font-bold tracking-wide text-emerald-100 uppercase"
                      : "text-[10px] font-semibold tracking-wide text-slate-500 uppercase"
                  }
                >
                  {isNext ? <Clock className="h-2.5 w-2.5" /> : null}
                  {slot.label}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums sm:text-sm">
                  {slot.time}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
