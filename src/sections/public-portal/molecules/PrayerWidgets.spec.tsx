// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicDashboardDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { CompactPrayerWidget } from "@/sections/public-portal/molecules/CompactPrayerWidget";
import { PrayerScheduleBar } from "@/sections/public-portal/molecules/PrayerScheduleBar";
import { MosqueTvDisplayView } from "@/sections/public-portal/organisms/MosqueTvDisplayView";

const SAMPLE_DASHBOARD: PublicDashboardDTO = {
  mosqueName: "Masjid Jami Al-Fattah",
  mosqueSlug: "masjid-al-fattah",
  mosqueAddress: "Jl. Raya Kamal, Kota Tangerang",
  updatedAt: "2026-12-18T11:45:00.000Z",
  totalUnrestrictedBalance: 16_000_000,
  formattedUnrestrictedBalance: "Rp 16.000.000",
  totalRestrictedBalance: 8_850_000,
  formattedRestrictedBalance: "Rp 8.850.000",
  totalBalance: 24_850_000,
  formattedTotalBalance: "Rp 24.850.000",
  weeklyIncome: 4_350_000,
  formattedWeeklyIncome: "Rp 4.350.000",
  weeklyExpense: 1_200_000,
  formattedWeeklyExpense: "Rp 1.200.000",
  funds: [],
  recentTransactions: [
    {
      date: "2026-12-18",
      description: "Infak Kotak Amal Jumat",
      fundName: "Dana Operasional",
      restrictionType: "UNRESTRICTED",
      type: "INCOME",
      amount: 3_150_000,
      formattedAmount: "Rp 3.150.000",
    },
  ],
  activeCampaigns: [],
  hijriDate: {
    year: 1447,
    month: 9,
    day: 12,
    monthName: "Ramadhan",
    formatted: "12 Ramadhan 1447 H",
    isRamadan: true,
    ramadanDay: 12,
  },
  prayerTimes: {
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
  },
};

describe("Prayer Schedule UI Components (Triple-A)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders MosqueTvDisplayView with Hijri date, Ramadan badge, countdown pill, and 7-slot prayer bar", async () => {
    // Arrange
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ success: true, data: SAMPLE_DASHBOARD }),
            { status: 200 },
          ),
      ),
    );

    // Act
    const { container } = render(
      <MosqueTvDisplayView slug="masjid-al-fattah" />,
    );

    // Assert
    expect(await screen.findByText(/Masjid Jami Al-Fattah/i)).toBeTruthy();
    expect(screen.getByText(/12 Ramadhan 1447 H/i)).toBeTruthy();
    expect(screen.getByText("Ramadan Hari ke-12")).toBeTruthy();
    expect(screen.getAllByText("04:02").length).toBeGreaterThan(0);
    expect(screen.getAllByText("04:12").length).toBeGreaterThan(0);
    expect(screen.getAllByText("11:52").length).toBeGreaterThan(0);
    expect(screen.getAllByText("15:19").length).toBeGreaterThan(0);
    expect(screen.getAllByText("18:06").length).toBeGreaterThan(0);
    expect(screen.getAllByText("19:22").length).toBeGreaterThan(0);
    expect(screen.getByText("Rp 24.850.000")).toBeTruthy();
    expect(container.querySelector(".tabular-nums")).toBeTruthy();
    expect(
      container.querySelectorAll("button, input, select, table").length,
    ).toBe(0);
  });

  it("renders CompactPrayerWidget with 5 daily prayers, Imsak, Hijri date, and tabular-nums without raw HTML form elements", () => {
    // Arrange & Act
    const { container } = render(
      <CompactPrayerWidget
        prayerTimes={SAMPLE_DASHBOARD.prayerTimes}
        hijriDate={SAMPLE_DASHBOARD.hijriDate}
      />,
    );

    // Assert
    expect(screen.getByText("12 Ramadhan 1447 H")).toBeTruthy();
    expect(screen.getByText("Ramadan Hari ke-12")).toBeTruthy();
    expect(screen.getByText("Kota Tangerang")).toBeTruthy();
    expect(screen.getByText("Imsak")).toBeTruthy();
    expect(screen.getByText("Subuh")).toBeTruthy();
    expect(screen.getByText("Dzuhur")).toBeTruthy();
    expect(screen.getByText("Ashar")).toBeTruthy();
    expect(screen.getByText("Maghrib")).toBeTruthy();
    expect(screen.getByText("Isya")).toBeTruthy();
    expect(container.querySelector(".tabular-nums")).toBeTruthy();
    expect(
      container.querySelectorAll("button, input, select, table").length,
    ).toBe(0);
  });

  it("renders PrayerScheduleBar highlighting the next prayer slot", () => {
    // Arrange
    const prayerTimes = SAMPLE_DASHBOARD.prayerTimes;
    if (!prayerTimes) {
      throw new Error("Expected prayerTimes");
    }

    // Act
    render(
      <PrayerScheduleBar prayerTimes={prayerTimes} nextPrayerKey="dzuhur" />,
    );

    // Assert
    expect(screen.getByText("BERIKUTNYA")).toBeTruthy();
    expect(screen.getByText(/Kemenag RI/i)).toBeTruthy();
  });
});
