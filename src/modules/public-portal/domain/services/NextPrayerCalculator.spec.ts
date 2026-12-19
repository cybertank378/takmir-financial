// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PrayerTimesDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import {
  formatSecondsToHhmmss,
  NextPrayerCalculator,
  parseHhmmToSeconds,
} from "@/modules/public-portal/domain/services/NextPrayerCalculator";

const SAMPLE_PRAYER_TIMES: PrayerTimesDTO = {
  date: "2026-12-18",
  timezone: "Asia/Jakarta",
  regionName: "Kota Tangerang",
  scheduleSource: "SIHAT_KEMENAG_OFFICIAL",
  imsak: "04:02",
  subuh: "04:12",
  terbit: "05:32",
  dhuha: "06:00",
  dzuhur: "11:52",
  ashar: "15:19",
  maghrib: "18:06",
  isya: "19:22",
};

describe("NextPrayerCalculator (Unit Tests — Triple-A)", () => {
  it("calculates Subuh as next prayer when current time is between Imsak and Subuh", () => {
    // Arrange — 04:05:00 WIB (UTC+7 -> 21:05:00 UTC previous day)
    const now = new Date("2026-12-17T21:05:00.000Z");

    // Act
    const result = NextPrayerCalculator.calculate(SAMPLE_PRAYER_TIMES, now);

    // Assert
    expect(result.currentPrayerKey).toBe("imsak");
    expect(result.nextPrayerKey).toBe("subuh");
    expect(result.nextPrayerLabel).toBe("Subuh");
    expect(result.nextPrayerTime).toBe("04:12");
    expect(result.isNextDay).toBe(false);
    expect(result.countdown).toBe("00:07:00");
    expect(result.signedCountdown).toBe("-00:07:00");
  });

  it("calculates Ashar as next prayer when current time is between Dzuhur and Ashar", () => {
    // Arrange — 13:19:00 WIB (UTC+7 -> 06:19:00 UTC)
    const now = new Date("2026-12-18T06:19:00.000Z");

    // Act
    const result = NextPrayerCalculator.calculate(SAMPLE_PRAYER_TIMES, now);

    // Assert
    expect(result.currentPrayerKey).toBe("dzuhur");
    expect(result.nextPrayerKey).toBe("ashar");
    expect(result.nextPrayerLabel).toBe("Ashar");
    expect(result.nextPrayerTime).toBe("15:19");
    expect(result.isNextDay).toBe(false);
    expect(result.countdown).toBe("02:00:00");
  });

  it("advances to Isya at exact Maghrib minute", () => {
    // Arrange — 18:06:00 WIB (UTC+7 -> 11:06:00 UTC)
    const now = new Date("2026-12-18T11:06:00.000Z");

    // Act
    const result = NextPrayerCalculator.calculate(SAMPLE_PRAYER_TIMES, now);

    // Assert
    expect(result.currentPrayerKey).toBe("maghrib");
    expect(result.nextPrayerKey).toBe("isya");
    expect(result.nextPrayerLabel).toBe("Isya");
    expect(result.countdown).toBe("01:16:00");
    expect(result.isNextDay).toBe(false);
  });

  it("rolls over to next day Subuh after Isya has passed", () => {
    // Arrange — 22:12:00 WIB (UTC+7 -> 15:12:00 UTC)
    const now = new Date("2026-12-18T15:12:00.000Z");

    // Act
    const result = NextPrayerCalculator.calculate(SAMPLE_PRAYER_TIMES, now);

    // Assert
    expect(result.currentPrayerKey).toBe("isya");
    expect(result.nextPrayerKey).toBe("subuh");
    expect(result.nextPrayerLabel).toBe("Subuh");
    expect(result.nextPrayerTime).toBe("04:12");
    expect(result.isNextDay).toBe(true);
    expect(result.countdown).toBe("06:00:00");
    expect(result.signedCountdown).toBe("-06:00:00");
  });

  it("handles invalid HH:MM strings, negative seconds, invalid timezone, and fallback schedule safely (negative)", () => {
    // Arrange
    const invalidTzSchedule: PrayerTimesDTO = {
      ...SAMPLE_PRAYER_TIMES,
      timezone: "Invalid/Zone_Name",
    };

    // Act
    const parsedInvalid = parseHhmmToSeconds("not-a-time");
    const formattedNegative = formatSecondsToHhmmss(-42);
    const fallbackResult = NextPrayerCalculator.calculate(
      invalidTzSchedule,
      new Date("2026-12-18T05:00:00.000Z"),
    );
    const fallbackSchedule = NextPrayerCalculator.buildFallbackSchedule(
      "2026-12-18",
      "Kota Tangerang",
    );

    // Assert
    expect(parsedInvalid).toBe(0);
    expect(formattedNegative).toBe("00:00:00");
    expect(fallbackResult.countdown).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(fallbackSchedule.prayerTimes.scheduleSource).toBe(
      "HISAB_KEMENAG_LOCAL",
    );
    expect(fallbackSchedule.prayerTimes.regionName).toBe("Kota Tangerang");
    expect(fallbackSchedule.hijriDate.formatted).toContain("H");
  });
});
