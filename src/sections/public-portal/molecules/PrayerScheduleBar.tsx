"use client";

import type { PrayerTimesDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import type { PrayerSlotKey } from "@/modules/public-portal/domain/services/NextPrayerCalculator";
import { Badge } from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";
import { StatusPill } from "@/shared-ui/components/StatusPill";

export interface PrayerScheduleBarProps {
  readonly prayerTimes: PrayerTimesDTO;
  readonly nextPrayerKey: PrayerSlotKey;
}

interface PrayerBarItem {
  readonly key: PrayerSlotKey;
  readonly label: string;
  readonly time: string;
}

function sourceLabel(source: PrayerTimesDTO["scheduleSource"]): string {
  if (source === "SIHAT_KEMENAG_OFFICIAL") {
    return "Jadwal Sholat Standar Kemenag RI (SIHAT)";
  }
  if (source === "BIMAS_ISLAM_KEMENAG") {
    return "Jadwal Sholat Standar Kemenag RI (Bimas Islam)";
  }
  return "Jadwal Sholat Standar Kemenag RI";
}

export function PrayerScheduleBar({
  prayerTimes,
  nextPrayerKey,
}: PrayerScheduleBarProps) {
  const items: readonly PrayerBarItem[] = [
    { key: "imsak", label: "IMSAK", time: prayerTimes.imsak },
    { key: "subuh", label: "SUBUH", time: prayerTimes.subuh },
    { key: "terbit", label: "TERBIT", time: prayerTimes.terbit },
    { key: "dzuhur", label: "DZUHUR", time: prayerTimes.dzuhur },
    { key: "ashar", label: "ASHAR", time: prayerTimes.ashar },
    { key: "maghrib", label: "MAGHRIB", time: prayerTimes.maghrib },
    { key: "isya", label: "ISYA", time: prayerTimes.isya },
  ];

  return (
    <section
      aria-label="Jadwal sholat resmi Kemenag RI"
      className="space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <Badge
          variant="soft"
          color="success"
          className="!border-emerald-500/30 !bg-emerald-950/70 !text-emerald-300"
        >
          {sourceLabel(prayerTimes.scheduleSource)}
        </Badge>
        <StatusPill
          label={`${prayerTimes.regionName} • ${prayerTimes.timezone}`}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7 xl:gap-3">
        {items.map((item) => {
          const isNext = item.key === nextPrayerKey;
          return (
            <Card
              key={item.key}
              className={
                isNext
                  ? "flex flex-col items-center justify-center !rounded-2xl !border-2 !border-emerald-400 !bg-gradient-to-b !from-[#0E3F31] !to-[#0A2524] !px-3 !py-3.5 text-center ring-2 ring-amber-400/35 shadow-lg shadow-emerald-950/60"
                  : "flex flex-col items-center justify-center !rounded-2xl !border !border-slate-700/60 !bg-[#0F182B]/90 !px-3 !py-3.5 text-center"
              }
            >
              {isNext ? (
                <span className="mb-1 text-[10px] font-extrabold tracking-widest text-amber-300 uppercase">
                  BERIKUTNYA
                </span>
              ) : null}
              <span
                className={
                  isNext
                    ? "text-xs font-extrabold tracking-widest text-white uppercase xl:text-sm"
                    : "text-xs font-semibold tracking-widest text-slate-400 uppercase xl:text-sm"
                }
              >
                {item.label}
              </span>
              <span className="mt-1 font-mono text-2xl font-extrabold tracking-wide text-white tabular-nums xl:text-3xl">
                {item.time}
              </span>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
