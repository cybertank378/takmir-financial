// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { ExportReportCsvUseCase } from "@/modules/reports/application/usecases/ExportReportCsvUseCase";
import { ExportReportPdfUseCase } from "@/modules/reports/application/usecases/ExportReportPdfUseCase";
import { GetFridayCashReportUseCase } from "@/modules/reports/application/usecases/GetFridayCashReportUseCase";
import { GetIsak35ActivityReportUseCase } from "@/modules/reports/application/usecases/GetIsak35ActivityReportUseCase";
import { GetIsak35PositionReportUseCase } from "@/modules/reports/application/usecases/GetIsak35PositionReportUseCase";
import { Isak35ReportCalculator } from "@/modules/reports/domain/calculators/Isak35ReportCalculator";
import type {
  FridayCashReportDTO,
  Isak35ActivityReportDTO,
  Isak35PositionReportDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import type { IReportRepository } from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportAuthorizationPolicy } from "@/modules/reports/domain/policies/ReportAuthorizationPolicy";
import { ReportController } from "@/modules/reports/infrastructure/http/ReportController";
import { ReportRepository } from "@/modules/reports/infrastructure/repo/ReportRepository";
import {
  reportExportQuerySchema,
  reportPeriodQuerySchema,
} from "@/modules/reports/infrastructure/validators/report.validator";

const { getAuthContextMock } = vi.hoisted(() => ({
  getAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  getAuthContext: getAuthContextMock,
}));

function makeFridayReport(): FridayCashReportDTO {
  return {
    startDate: "2026-12-10",
    endDate: "2026-12-17",
    totalOpeningBalance: 10_000_000,
    totalIncome: 3_500_000,
    totalExpense: 1_200_000,
    totalClosingBalance: 12_300_000,
    funds: [
      {
        fundId: "f-1",
        fundCode: "FND-OPS",
        fundName: 'Dana Operasional, "Masjid"',
        restrictionType: "UNRESTRICTED",
        openingBalance: 10_000_000,
        totalIncome: 3_500_000,
        totalExpense: 1_200_000,
        closingBalance: 12_300_000,
      },
    ],
    transactions: [],
  };
}

function makePositionReport(balanced = true): Isak35PositionReportDTO {
  return {
    asOfDate: "2026-12-17",
    assets: [
      {
        accountCode: "1101",
        accountName: "Kas Operasional",
        amount: 15_000_000,
      },
    ],
    liabilities: [
      { accountCode: "2101", accountName: "Utang Listrik", amount: 2_000_000 },
    ],
    netAssetsUnrestricted: [
      {
        accountCode: "3101",
        accountName: "Aset Neto Tanpa Pembatasan",
        amount: 8_000_000,
      },
    ],
    netAssetsRestricted: [
      {
        accountCode: "3201",
        accountName: "Aset Neto Wakaf",
        amount: 5_000_000,
      },
    ],
    totalAssets: balanced ? 15_000_000 : 14_000_000,
    totalLiabilities: 2_000_000,
    totalNetAssetsUnrestricted: 8_000_000,
    totalNetAssetsRestricted: 5_000_000,
    totalNetAssets: 13_000_000,
    isBalanced: balanced,
  };
}

function makeActivityReport(): Isak35ActivityReportDTO {
  return {
    startDate: "2026-12-01",
    endDate: "2026-12-17",
    unrestricted: {
      restrictionType: "UNRESTRICTED",
      revenues: [
        { accountCode: "4101", accountName: "Infak Jumat", amount: 5_000_000 },
      ],
      expenses: [
        {
          accountCode: "5101",
          accountName: "Listrik & Air",
          amount: 1_500_000,
        },
      ],
      totalRevenue: 5_000_000,
      totalExpense: 1_500_000,
      netChange: 3_500_000,
    },
    restricted: {
      restrictionType: "RESTRICTED",
      revenues: [
        {
          accountCode: "4201",
          accountName: "Donasi Kubah",
          amount: 10_000_000,
        },
      ],
      expenses: [
        {
          accountCode: "5201",
          accountName: "Material Kubah",
          amount: 4_000_000,
        },
      ],
      totalRevenue: 10_000_000,
      totalExpense: 4_000_000,
      netChange: 6_000_000,
    },
    totalRevenue: 15_000_000,
    totalExpense: 5_500_000,
    totalNetChange: 9_500_000,
  };
}

function makeMockReportRepo(
  overrides: Partial<IReportRepository> = {},
): IReportRepository {
  return {
    getFridayCashReport: vi.fn(async () => Result.ok(makeFridayReport())),
    getIsak35PositionReport: vi.fn(async () => Result.ok(makePositionReport())),
    getIsak35ActivityReport: vi.fn(async () => Result.ok(makeActivityReport())),
    exportReportPdf: vi.fn(async () =>
      Result.ok({
        bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46]),
        contentType: "application/pdf",
        filename: "laporan-friday-2026-12-10-sd-2026-12-17.pdf",
      }),
    ),
    ...overrides,
  };
}

describe("Reports ISAK 35 & Export Module (Unit Tests — Triple-A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  describe("Isak35ReportCalculator & Validators", () => {
    it("calculates integer totals and validates balanced vs unbalanced position equation", () => {
      // Arrange
      const items = [
        { accountCode: "1101", accountName: "Kas", amount: 10_000_000 },
        { accountCode: "1102", accountName: "Bank", amount: 5_000_000 },
      ];

      // Act
      const sumOk = Isak35ReportCalculator.sumLineItems(items);
      const sumFloat = Isak35ReportCalculator.sumLineItems([
        { accountCode: "1101", accountName: "Kas", amount: 100.5 },
      ]);
      const fridayOk = Isak35ReportCalculator.calculateFridayClosingBalance(
        10_000_000,
        3_000_000,
        1_000_000,
      );
      const fridayBad = Isak35ReportCalculator.calculateFridayClosingBalance(
        10.5,
        0,
        0,
      );
      const netChangeOk = Isak35ReportCalculator.calculateNetAssetChange(
        5_000_000,
        2_000_000,
      );
      const netChangeBad = Isak35ReportCalculator.calculateNetAssetChange(
        5_000_000,
        1.25,
      );
      const balancedRes = Isak35ReportCalculator.validateBalanceSheetEquation(
        makePositionReport(true),
      );
      const unbalancedRes = Isak35ReportCalculator.validateBalanceSheetEquation(
        makePositionReport(false),
      );

      // Assert
      expect(sumOk.getValue()).toBe(15_000_000);
      expect(sumFloat.getError().code).toBe("ERR_INVALID_REPORT_INTEGER");
      expect(fridayOk.getValue()).toBe(12_000_000);
      expect(fridayBad.isFailure).toBe(true);
      expect(netChangeOk.getValue()).toBe(3_000_000);
      expect(netChangeBad.isFailure).toBe(true);
      expect(balancedRes.isSuccess).toBe(true);
      expect(unbalancedRes.getError().code).toBe(
        "ERR_UNBALANCED_POSITION_REPORT",
      );
    });

    it("rejects endDate < startDate in report.validator.ts (negative & positive)", () => {
      // Arrange & Act
      const validPeriod = reportPeriodQuerySchema.safeParse({
        startDate: "2026-12-01",
        endDate: "2026-12-17",
      });
      const invertedPeriod = reportPeriodQuerySchema.safeParse({
        startDate: "2026-12-20",
        endDate: "2026-12-10",
      });
      const invertedExport = reportExportQuerySchema.safeParse({
        startDate: "2026-12-20",
        endDate: "2026-12-10",
        type: "friday",
        format: "csv",
      });

      // Assert
      expect(validPeriod.success).toBe(true);
      expect(invertedPeriod.success).toBe(false);
      expect(invertedExport.success).toBe(false);
    });
  });

  describe("ReportAuthorizationPolicy & UseCases (including UTF-8 BOM CSV)", () => {
    const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };
    const staff = { userId: "u-4", role: "STAFF", tenantId: "t-1" };

    it("allows OWNER/TREASURER/AUDITOR and generates UTF-8 BOM CSV with proper escaping", async () => {
      // Arrange
      const repo = makeMockReportRepo();
      const fridayUc = new GetFridayCashReportUseCase(repo);
      const positionUc = new GetIsak35PositionReportUseCase(repo);
      const activityUc = new GetIsak35ActivityReportUseCase(repo);
      const csvUc = new ExportReportCsvUseCase(repo);
      const pdfUc = new ExportReportPdfUseCase(repo);
      const period = { startDate: "2026-12-10", endDate: "2026-12-17" };

      // Act
      const fridayRes = await fridayUc.execute({
        context: auditor,
        query: period,
      });
      const posRes = await positionUc.execute({
        context: auditor,
        query: period,
      });
      const actRes = await activityUc.execute({
        context: auditor,
        query: period,
      });

      const csvFriday = await csvUc.execute({
        context: auditor,
        query: { ...period, type: "friday", format: "csv" },
      });
      const csvPosition = await csvUc.execute({
        context: auditor,
        query: { ...period, type: "position", format: "csv" },
      });
      const csvActivity = await csvUc.execute({
        context: auditor,
        query: { ...period, type: "activity", format: "csv" },
      });
      const pdfRes = await pdfUc.execute({
        context: auditor,
        query: { ...period, type: "friday", format: "pdf" },
      });

      // Negative: STAFF forbidden
      const staffForbidden = await ReportAuthorizationPolicy.canExport(staff);

      // Assert
      expect(fridayRes.isSuccess).toBe(true);
      expect(posRes.getValue().isBalanced).toBe(true);
      expect(actRes.isSuccess).toBe(true);

      // UTF-8 BOM + escaped quotes/commas + clean integer Rupiah
      expect(csvFriday.getValue().csvContent.startsWith("\uFEFF")).toBe(true);
      expect(csvFriday.getValue().csvContent).toContain(
        '"Dana Operasional, ""Masjid"""',
      );
      expect(csvFriday.getValue().csvContent).toContain("12300000");

      expect(csvPosition.getValue().csvContent.startsWith("\uFEFF")).toBe(true);
      expect(csvActivity.getValue().csvContent.startsWith("\uFEFF")).toBe(true);
      expect(pdfRes.isSuccess).toBe(true);
      expect(staffForbidden.isFailure).toBe(true);
    });
  });

  describe("ReportRepository & ReportController", () => {
    it("calls Golang reporting endpoints and streams CSV/PDF attachments with no-store", async () => {
      // Arrange
      getAuthContextMock.mockResolvedValue({
        userId: "u-1",
        role: "OWNER",
        tenantId: "t-1",
        tenantSlug: "al-ikhlas",
        accessToken: "jwt-123",
      });

      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const repo = new ReportRepository("http://127.0.0.1:2000");

      fetchMock
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeFridayReport() }), {
            status: 200,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makePositionReport() }), {
            status: 200,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeActivityReport() }), {
            status: 200,
          }),
        )
        .mockResolvedValueOnce(
          new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46]), {
            status: 200,
            headers: { "Content-Type": "application/pdf" },
          }),
        )
        .mockRejectedValueOnce(new Error("ECONNREFUSED"));

      const period = { startDate: "2026-12-10", endDate: "2026-12-17" };

      // Act
      const r1 = await repo.getFridayCashReport(period);
      const r2 = await repo.getIsak35PositionReport(period);
      const r3 = await repo.getIsak35ActivityReport(period);
      const r4 = await repo.exportReportPdf({
        ...period,
        type: "friday",
        format: "pdf",
      });
      const r5 = await repo.getFridayCashReport(period);

      // Controller tests
      const mockRepo = makeMockReportRepo();
      const controller = new ReportController({
        getFridayCashReportUseCase: new GetFridayCashReportUseCase(mockRepo),
        getIsak35PositionReportUseCase: new GetIsak35PositionReportUseCase(
          mockRepo,
        ),
        getIsak35ActivityReportUseCase: new GetIsak35ActivityReportUseCase(
          mockRepo,
        ),
        exportReportCsvUseCase: new ExportReportCsvUseCase(mockRepo),
        exportReportPdfUseCase: new ExportReportPdfUseCase(mockRepo),
      });

      const fridayHttp = await controller.getFridayCashReport(
        new Request(
          "http://localhost/api/reports/friday?startDate=2026-12-10&endDate=2026-12-17",
        ),
      );
      const badDateHttp = await controller.getFridayCashReport(
        new Request(
          "http://localhost/api/reports/friday?startDate=2026-12-20&endDate=2026-12-10",
        ),
      );
      const csvHttp = await controller.exportReport(
        new Request(
          "http://localhost/api/reports/export?type=friday&format=csv&startDate=2026-12-10&endDate=2026-12-17",
        ),
      );
      const pdfHttp = await controller.exportReport(
        new Request(
          "http://localhost/api/reports/export?type=friday&format=pdf&startDate=2026-12-10&endDate=2026-12-17",
        ),
      );

      // Assert
      expect(r1.isSuccess).toBe(true);
      expect(r2.isSuccess).toBe(true);
      expect(r3.isSuccess).toBe(true);
      expect(r4.isSuccess).toBe(true);
      expect(r5.getError()).toBeInstanceOf(ApiError);

      expect(fridayHttp.status).toBe(200);
      expect(badDateHttp.status).toBe(400);
      expect(csvHttp.status).toBe(200);
      expect(csvHttp.headers.get("Content-Type")).toBe(
        "text/csv; charset=utf-8",
      );
      expect(csvHttp.headers.get("Content-Disposition")).toContain(
        "attachment",
      );
      expect(csvHttp.headers.get("Cache-Control")).toBe("private, no-store");
      expect(pdfHttp.status).toBe(200);
      expect(pdfHttp.headers.get("Content-Type")).toBe("application/pdf");
    });
  });
});
