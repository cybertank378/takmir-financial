// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { ExportPublicCashCsvUseCase } from "@/modules/public-portal/application/usecases/ExportPublicCashCsvUseCase";
import { GetPublicDashboardUseCase } from "@/modules/public-portal/application/usecases/GetPublicDashboardUseCase";
import { GetPublicPrayerTimesUseCase } from "@/modules/public-portal/application/usecases/GetPublicPrayerTimesUseCase";
import { PaginatePublicDirectoryUseCase } from "@/modules/public-portal/application/usecases/PaginatePublicDirectoryUseCase";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";
import { PublicPortalMapper } from "@/modules/public-portal/domain/mappers/PublicPortalMapper";
import { PublicFieldSanitizer } from "@/modules/public-portal/domain/sanitizers/PublicFieldSanitizer";
import { NextPrayerCalculator } from "@/modules/public-portal/domain/services/NextPrayerCalculator";
import { PublicPortalController } from "@/modules/public-portal/infrastructure/http/PublicPortalController";
import { PublicPortalRepository } from "@/modules/public-portal/infrastructure/repo/PublicPortalRepository";

function makePublicDashboard() {
  return PublicPortalMapper.toDashboardDTO("al-ikhlas", {
    mosque_name: "Masjid Al-Ikhlas",
    mosque_slug: "al-ikhlas",
    mosque_address: "Jl. Raya Cipondoh",
    total_unrestricted_balance: 12_000_000,
    total_restricted_balance: 8_000_000,
    weekly_income: 3_000_000,
    weekly_expense: 1_000_000,
    funds: [
      {
        fund_code: "FND-OPS",
        fund_name: "Dana Operasional",
        restriction_type: "UNRESTRICTED",
        balance: 12_000_000,
      },
    ],
    recent_transactions: [
      {
        date: "2026-12-17",
        description: "Infak Jumat",
        fund_name: "Dana Operasional",
        restriction_type: "UNRESTRICTED",
        type: "INCOME",
        amount: 3_000_000,
      },
    ],
    active_campaigns: [
      {
        slug: "renovasi-kubah",
        title: "Renovasi Kubah",
        target_amount: 50_000_000,
        collected_amount: 25_000_000,
        qris_payload: "000201010212...",
      },
    ],
  });
}

describe("Public Portal Module (Unit Tests — Triple-A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("strips all private/PII fields recursively in PublicFieldSanitizer (positive & negative)", () => {
    // Arrange
    const raw = {
      mosqueName: "Masjid Al-Ikhlas",
      email: "bendahara@masjid.id",
      phone: "08123456789",
      accessToken: "secret-jwt",
      treasurerName: "H. Budi",
      nested: {
        createdBy: "user-123",
        safeField: "ok",
      },
      list: [{ approvedBy: "owner-1", amount: 100_000 }],
    };

    // Act
    const sanitized = PublicFieldSanitizer.sanitize(raw) as Record<
      string,
      unknown
    >;

    // Assert
    expect(sanitized.mosqueName).toBe("Masjid Al-Ikhlas");
    expect(sanitized.email).toBeUndefined();
    expect(sanitized.phone).toBeUndefined();
    expect(sanitized.accessToken).toBeUndefined();
    expect(sanitized.treasurerName).toBeUndefined();
    expect(
      (sanitized.nested as Record<string, unknown>).createdBy,
    ).toBeUndefined();
    expect((sanitized.nested as Record<string, unknown>).safeField).toBe("ok");
    expect(
      (sanitized.list as Array<Record<string, unknown>>)[0]?.approvedBy,
    ).toBeUndefined();
  });

  it("executes UseCases and rejects invalid slugs (positive & negative)", async () => {
    // Arrange
    const dashboard = makePublicDashboard();
    const repo: IPublicPortalRepository = {
      getPublicDashboard: vi.fn(async () => Result.ok(dashboard)),
      getPrayerTimes: vi.fn(async () =>
        Result.ok(NextPrayerCalculator.buildFallbackSchedule("2026-12-18")),
      ),
      paginateDirectory: vi.fn(async () =>
        Result.ok({
          items: [
            {
              slug: "al-ikhlas",
              name: "Masjid Al-Ikhlas",
              address: "Cipondoh",
              regionCode: "36.71.05",
            },
          ],
          pagination: createPaginationMeta(1, 12, 1),
        }),
      ),
    };

    const getDashUc = new GetPublicDashboardUseCase(repo);
    const dirUc = new PaginatePublicDirectoryUseCase(repo);
    const csvUc = new ExportPublicCashCsvUseCase(repo);

    // Act
    const okDash = await getDashUc.execute({ slug: "al-ikhlas" });
    const badDash = await getDashUc.execute({ slug: "../evil" });
    const okDir = await dirUc.execute({ query: { page: 1, limit: 12 } });
    const okCsv = await csvUc.execute({ slug: "al-ikhlas" });
    const badCsv = await csvUc.execute({ slug: "" });

    // Assert
    expect(okDash.isSuccess).toBe(true);
    expect(okDash.getValue().formattedTotalBalance).toBe("Rp 20.000.000");
    expect(badDash.isFailure).toBe(true);
    expect(badDash.getError().statusCode).toBe(400);
    expect(okDir.isSuccess).toBe(true);
    expect(okCsv.getValue().csvContent.startsWith("\uFEFF")).toBe(true);
    expect(badCsv.isFailure).toBe(true);
  });

  it("fetches tv-summary from Gateway, queries Prisma directory, and handles Controller HTTP responses", async () => {
    // Arrange
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              mosque_name: "Masjid Al-Ikhlas",
              total_unrestricted_balance: 5_000_000,
              total_restricted_balance: 2_000_000,
              email: "should-be-stripped@masjid.id",
            },
          }),
          { status: 200 },
        ),
      )
      .mockRejectedValueOnce(new Error("ECONNREFUSED"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              items: [
                {
                  slug: "al-ikhlas",
                  name: "Masjid Al-Ikhlas",
                  address: "Cipondoh",
                  region_code: "36.71.05",
                },
              ],
              total: 1,
              page: 1,
              limit: 12,
            },
          }),
          { status: 200 },
        ),
      );

    const repo = new PublicPortalRepository("http://127.0.0.1:2000");
    const controller = new PublicPortalController({
      getPublicDashboardUseCase: new GetPublicDashboardUseCase(repo),
      getPublicPrayerTimesUseCase: new GetPublicPrayerTimesUseCase(repo),
      paginatePublicDirectoryUseCase: new PaginatePublicDirectoryUseCase(repo),
      exportPublicCashCsvUseCase: new ExportPublicCashCsvUseCase(repo),
    });

    // Act
    const dashHttp = await controller.getDashboard(
      new Request("http://localhost/api/public/dashboard?slug=al-ikhlas"),
    );
    const errDash = await repo.getPublicDashboard("al-ikhlas");
    const dirHttp = await controller.paginateDirectory(
      new Request("http://localhost/api/public/directory?search=ikhlas"),
    );

    // Assert
    expect(dashHttp.status).toBe(200);
    const dashJson = (await dashHttp.json()) as {
      data: Record<string, unknown>;
    };
    expect(dashJson.data.email).toBeUndefined();
    expect(errDash.getError()).toBeInstanceOf(ApiError);
    expect(dirHttp.status).toBe(200);
  });

  it("maps Golang TVSummary payload including hijri_date, prayer_times, and weekly_friday_report.transactions", () => {
    // Arrange
    const rawGolangPayload = {
      slug: "masjid-al-fattah",
      mosque_name: "Masjid Jami Al-Fattah",
      display_mode: "NORMAL",
      hijri_date: {
        year: 1447,
        month: 9,
        day: 12,
        month_name: "Ramadhan",
        formatted: "12 Ramadhan 1447 H",
        is_ramadan: true,
        ramadan_day: 12,
      },
      prayer_times: {
        date: "2026-12-18",
        timezone: "Asia/Jakarta",
        region_name: "Kota Tangerang",
        schedule_source: "SIHAT_KEMENAG_OFFICIAL",
        imsak: "04:02",
        subuh: "04:12",
        terbit: "05:32",
        dhuha: "06:00",
        dzuhur: "11:52",
        ashar: "15:19",
        maghrib: "18:06",
        isya: "19:22",
      },
      total_unrestricted: 15_000_000,
      total_restricted: 9_850_000,
      weekly_friday_report: {
        total_inflow: 4_350_000,
        total_outflow: 1_200_000,
        transactions: [
          {
            date: "2026-12-18",
            description: "Infak Kotak Amal Jumat",
            inflow: 3_150_000,
            outflow: 0,
          },
          {
            date: "2026-12-18",
            description: "Token Listrik & Kebersihan",
            inflow: 0,
            outflow: 850_000,
          },
        ],
      },
    };

    // Act
    const dto = PublicPortalMapper.toDashboardDTO(
      "masjid-al-fattah",
      rawGolangPayload,
    );

    // Assert
    expect(dto.totalUnrestrictedBalance).toBe(15_000_000);
    expect(dto.totalRestrictedBalance).toBe(9_850_000);
    expect(dto.totalBalance).toBe(24_850_000);
    expect(dto.weeklyIncome).toBe(4_350_000);
    expect(dto.weeklyExpense).toBe(1_200_000);
    expect(dto.hijriDate?.isRamadan).toBe(true);
    expect(dto.hijriDate?.ramadanDay).toBe(12);
    expect(dto.prayerTimes?.scheduleSource).toBe("SIHAT_KEMENAG_OFFICIAL");
    expect(dto.prayerTimes?.dzuhur).toBe("11:52");
    expect(dto.recentTransactions).toHaveLength(2);
    expect(dto.recentTransactions[0]?.type).toBe("INCOME");
    expect(dto.recentTransactions[0]?.amount).toBe(3_150_000);
    expect(dto.recentTransactions[1]?.type).toBe("EXPENSE");
    expect(dto.recentTransactions[1]?.amount).toBe(850_000);
  });

  it("handles GET /api/public/prayer-times with fallback when gateway is unreachable", async () => {
    // Arrange
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error("Offline"));
    vi.stubGlobal("fetch", fetchMock);
    const repo = new PublicPortalRepository("http://127.0.0.1:2000");
    const controller = new PublicPortalController({
      getPublicDashboardUseCase: new GetPublicDashboardUseCase(repo),
      getPublicPrayerTimesUseCase: new GetPublicPrayerTimesUseCase(repo),
      paginatePublicDirectoryUseCase: new PaginatePublicDirectoryUseCase(repo),
      exportPublicCashCsvUseCase: new ExportPublicCashCsvUseCase(repo),
    });

    // Act
    const res = await controller.getPrayerTimes(
      new Request("http://localhost/api/public/prayer-times?date=2026-12-18"),
    );

    // Assert
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      data: { prayerTimes: { scheduleSource: string; subuh: string } };
    };
    expect(body.data.prayerTimes.scheduleSource).toBe("HISAB_KEMENAG_LOCAL");
    expect(body.data.prayerTimes.subuh).toMatch(/^\d{2}:\d{2}$/);
  });
});
