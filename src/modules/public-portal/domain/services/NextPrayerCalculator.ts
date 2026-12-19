import type {
  HijriDateDTO,
  PrayerTimesDTO,
  PublicPrayerScheduleResponseDTO,
} from "@/modules/public-portal/domain/dto/PublicPortalDTO";

export type PrayerSlotKey =
  | "imsak"
  | "subuh"
  | "terbit"
  | "dzuhur"
  | "ashar"
  | "maghrib"
  | "isya";

export interface PrayerTargetSlot {
  readonly key: PrayerSlotKey;
  readonly label: string;
  readonly time: string;
}

export interface NextPrayerCalculation {
  readonly currentPrayerKey: PrayerSlotKey;
  readonly currentPrayerLabel: string;
  readonly nextPrayerKey: PrayerSlotKey;
  readonly nextPrayerLabel: string;
  readonly nextPrayerTime: string;
  readonly isNextDay: boolean;
  readonly remainingSeconds: number;
  readonly countdown: string;
  readonly signedCountdown: string;
}

const TARGET_PRAYERS: readonly {
  readonly key: PrayerSlotKey;
  readonly label: string;
}[] = [
  { key: "imsak", label: "Imsak" },
  { key: "subuh", label: "Subuh" },
  { key: "dzuhur", label: "Dzuhur" },
  { key: "ashar", label: "Ashar" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isya", label: "Isya" },
];

export function parseHhmmToSeconds(hhmm: string): number {
  const [hRaw, mRaw] = hhmm.trim().split(":");
  const h = Number.parseInt(hRaw ?? "0", 10);
  const m = Number.parseInt(mRaw ?? "0", 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) {
    return 0;
  }
  return (
    Math.max(0, Math.min(23, h)) * 3600 + Math.max(0, Math.min(59, m)) * 60
  );
}

export function formatSecondsToHhmmss(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function getZonedSecondsOfDay(now: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone,
    }).formatToParts(now);

    const rawHour = Number.parseInt(
      parts.find((p) => p.type === "hour")?.value ?? "0",
      10,
    );
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number.parseInt(
      parts.find((p) => p.type === "minute")?.value ?? "0",
      10,
    );
    const second = Number.parseInt(
      parts.find((p) => p.type === "second")?.value ?? "0",
      10,
    );

    return hour * 3600 + minute * 60 + second;
  } catch {
    return (
      now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()
    );
  }
}

export const NextPrayerCalculator = {
  calculate(
    prayerTimes: PrayerTimesDTO,
    now: Date = new Date(),
  ): NextPrayerCalculation {
    const timeZone = prayerTimes.timezone || "Asia/Jakarta";
    const nowSeconds = getZonedSecondsOfDay(now, timeZone);

    const schedule: readonly (PrayerTargetSlot & { seconds: number })[] =
      TARGET_PRAYERS.map((slot) => {
        const time = prayerTimes[slot.key];
        return {
          key: slot.key,
          label: slot.label,
          time,
          seconds: parseHhmmToSeconds(time),
        };
      });

    let nextIndex = -1;
    for (let i = 0; i < schedule.length; i += 1) {
      const entry = schedule[i];
      if (entry && entry.seconds > nowSeconds) {
        nextIndex = i;
        break;
      }
    }

    // Rollover ke Subuh esok hari apabila waktu Isya sudah lewat
    if (nextIndex === -1) {
      const subuhSlot = schedule[1] ?? schedule[0];
      const isyaSlot = schedule[schedule.length - 1] ?? schedule[0];
      const remainingSeconds = 24 * 3600 - nowSeconds + subuhSlot.seconds;
      const countdown = formatSecondsToHhmmss(remainingSeconds);
      return {
        currentPrayerKey: isyaSlot.key,
        currentPrayerLabel: isyaSlot.label,
        nextPrayerKey: subuhSlot.key,
        nextPrayerLabel: subuhSlot.label,
        nextPrayerTime: subuhSlot.time,
        isNextDay: true,
        remainingSeconds,
        countdown,
        signedCountdown: `-${countdown}`,
      };
    }

    const nextSlot = schedule[nextIndex] ?? schedule[0];
    const prevSlot =
      nextIndex > 0
        ? (schedule[nextIndex - 1] ?? schedule[0])
        : (schedule[schedule.length - 1] ?? schedule[0]);
    const remainingSeconds = Math.max(0, nextSlot.seconds - nowSeconds);
    const countdown = formatSecondsToHhmmss(remainingSeconds);

    return {
      currentPrayerKey: prevSlot.key,
      currentPrayerLabel: prevSlot.label,
      nextPrayerKey: nextSlot.key,
      nextPrayerLabel: nextSlot.label,
      nextPrayerTime: nextSlot.time,
      isNextDay: false,
      remainingSeconds,
      countdown,
      signedCountdown: `-${countdown}`,
    };
  },

  buildFallbackSchedule(
    dateInput?: string | null,
    regionName = "Kota Tangerang",
  ): PublicPrayerScheduleResponseDTO {
    const baseDate =
      dateInput && !Number.isNaN(Date.parse(dateInput))
        ? new Date(dateInput)
        : new Date();
    const gregorianDate = baseDate.toISOString().slice(0, 10);
    const dayNameId = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      timeZone: "Asia/Jakarta",
    }).format(baseDate);

    const hijriDate: HijriDateDTO = {
      year: 1448,
      month: 7,
      day: 8,
      monthName: "Rajab",
      formatted: "8 Rajab 1448 H",
      isRamadan: false,
      ramadanDay: 0,
    };

    const prayerTimes: PrayerTimesDTO = {
      date: gregorianDate,
      timezone: "Asia/Jakarta",
      regionName,
      scheduleSource: "HISAB_KEMENAG_LOCAL",
      imsak: "04:02",
      subuh: "04:12",
      terbit: "05:32",
      dhuha: "06:00",
      dzuhur: "11:52",
      ashar: "15:19",
      maghrib: "18:06",
      isya: "19:22",
    };

    return {
      hijriDate,
      prayerTimes,
      gregorianDate,
      dayNameId,
    };
  },
};
