// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { CreateCampaignUseCase } from "@/modules/donations/application/usecases/CreateCampaignUseCase";
import { CreateDonationCheckoutUseCase } from "@/modules/donations/application/usecases/CreateDonationCheckoutUseCase";
import { GetDonationStatusUseCase } from "@/modules/donations/application/usecases/GetDonationStatusUseCase";
import { PaginateCampaignsUseCase } from "@/modules/donations/application/usecases/PaginateCampaignsUseCase";
import { PaginateDonationsUseCase } from "@/modules/donations/application/usecases/PaginateDonationsUseCase";
import { UpdateCampaignStatusUseCase } from "@/modules/donations/application/usecases/UpdateCampaignStatusUseCase";
import type { CampaignEntity } from "@/modules/donations/domain/entities/CampaignEntity";
import type { DonationEntity } from "@/modules/donations/domain/entities/DonationEntity";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";
import { DonationMapper } from "@/modules/donations/domain/mappers/DonationMapper";
import { DonationController } from "@/modules/donations/infrastructure/http/DonationController";
import { ExportReportCsvUseCase } from "@/modules/reports/application/usecases/ExportReportCsvUseCase";
import { ExportReportPdfUseCase } from "@/modules/reports/application/usecases/ExportReportPdfUseCase";
import { GetFridayCashReportUseCase } from "@/modules/reports/application/usecases/GetFridayCashReportUseCase";
import { GetIsak35ActivityReportUseCase } from "@/modules/reports/application/usecases/GetIsak35ActivityReportUseCase";
import { GetIsak35PositionReportUseCase } from "@/modules/reports/application/usecases/GetIsak35PositionReportUseCase";
import type { IReportRepository } from "@/modules/reports/domain/interfaces/IReportRepository";
import { ReportController } from "@/modules/reports/infrastructure/http/ReportController";

const { getAuthContextMock } = vi.hoisted(() => ({
  getAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  getAuthContext: getAuthContextMock,
}));

const UUID_FUND = "22222222-2222-4222-8222-222222222222";

function createInMemoryDonationRepo() {
  const campaigns = new Map<string, CampaignEntity>();
  const donations = new Map<string, DonationEntity>();
  const recordedIdempotencyKeys: string[] = [];

  const repo: IDonationRepository = {
    paginateCampaigns: async () =>
      Result.ok({
        items: Array.from(campaigns.values()),
        pagination: createPaginationMeta(1, 20, campaigns.size),
      }),
    getCampaignById: async (id) => Result.ok(campaigns.get(id) ?? null),
    createCampaign: async (dto, idempotencyKey) => {
      if (idempotencyKey) recordedIdempotencyKeys.push(idempotencyKey);
      const id = crypto.randomUUID();
      const entity = CampaignMapper.toDomain({
        id,
        tenant_id: "tenant-1",
        fund_id: dto.fundId,
        title: dto.title,
        slug: dto.slug ?? dto.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: dto.description ?? null,
        target_amount: dto.targetAmount,
        collected_amount: 0,
        status: "ACTIVE",
        start_date: dto.startDate,
        end_date: dto.endDate ?? null,
        qris_payload: dto.qrisPayload ?? "00020101021226680016ID.CO.QRIS.WWW",
      }).getValue();
      campaigns.set(id, entity);
      return Result.ok(entity);
    },
    updateCampaignStatus: async (id, status) => {
      const existing = campaigns.get(id);
      if (!existing) {
        return Result.fail(new Error("Not found") as never);
      }
      const updated = CampaignMapper.toDomain({
        id: existing.id,
        tenant_id: existing.tenantId,
        fund_id: existing.fundId,
        title: existing.title,
        slug: existing.slug,
        target_amount: existing.targetAmount.amount,
        collected_amount: existing.collectedAmount.amount,
        status,
        start_date: existing.startDate.toISOString().slice(0, 10),
      }).getValue();
      campaigns.set(id, updated);
      return Result.ok(updated);
    },
    paginateDonations: async () =>
      Result.ok({
        items: Array.from(donations.values()),
        pagination: createPaginationMeta(1, 20, donations.size),
      }),
    createDonationCheckout: async (dto, idempotencyKey) => {
      if (idempotencyKey) recordedIdempotencyKeys.push(idempotencyKey);
      const id = crypto.randomUUID();
      const entity = DonationMapper.toDomain({
        id,
        campaign_id: dto.campaignId,
        donor_name: dto.donorName,
        is_anonymous: Boolean(dto.isAnonymous),
        amount: dto.amount,
        payment_method: dto.paymentMethod,
        status: "PENDING",
        payment_url: `https://pay.takmiramanah.id/qris/${id}`,
        qr_string: "00020101021226680016ID.CO.QRIS.WWW5802ID",
        expires_at: new Date(Date.now() + 900_000).toISOString(),
        paid_at: null,
      }).getValue();
      donations.set(id, entity);
      return Result.ok(entity);
    },
    getDonationById: async (id) => Result.ok(donations.get(id) ?? null),
    getDonationReceipt: async () => Result.ok(null),
    getDonorAnnualSummary: async (query) =>
      Result.ok({
        donorName: query.donorName,
        year: query.year,
        totalDonationsCount: 0,
        totalAmount: 0,
        formattedTotalAmount: "Rp 0",
        items: [],
      }),
    createPledge: async () =>
      Result.fail(new Error("Not implemented") as never),
    paginatePledges: async () =>
      Result.ok({
        items: [],
        pagination: createPaginationMeta(1, 20, 0),
      }),
  };

  return { repo, recordedIdempotencyKeys };
}

function createStaticReportRepo(): IReportRepository {
  return {
    getFridayCashReport: async (query) =>
      Result.ok({
        startDate: query.startDate,
        endDate: query.endDate,
        totalOpeningBalance: 15_000_000,
        totalIncome: 4_500_000,
        totalExpense: 1_500_000,
        totalClosingBalance: 18_000_000,
        funds: [
          {
            fundId: "f-unres",
            fundCode: "FND-OPS",
            fundName: "Dana Operasional Masjid",
            restrictionType: "UNRESTRICTED",
            openingBalance: 10_000_000,
            totalIncome: 2_500_000,
            totalExpense: 1_500_000,
            closingBalance: 11_000_000,
          },
          {
            fundId: "f-res",
            fundCode: "FND-YATIM",
            fundName: "Dana Santunan Yatim",
            restrictionType: "RESTRICTED",
            openingBalance: 5_000_000,
            totalIncome: 2_000_000,
            totalExpense: 0,
            closingBalance: 7_000_000,
          },
        ],
        transactions: [],
      }),
    getIsak35PositionReport: async (query) =>
      Result.ok({
        asOfDate: query.endDate,
        assets: [
          {
            accountCode: "1101",
            accountName: "Kas Masjid",
            amount: 18_000_000,
          },
        ],
        liabilities: [
          {
            accountCode: "2101",
            accountName: "Utang Operasional",
            amount: 1_000_000,
          },
        ],
        netAssetsUnrestricted: [
          {
            accountCode: "3101",
            accountName: "Aset Neto Operasional",
            amount: 10_000_000,
          },
        ],
        netAssetsRestricted: [
          {
            accountCode: "3201",
            accountName: "Aset Neto Yatim",
            amount: 7_000_000,
          },
        ],
        totalAssets: 18_000_000,
        totalLiabilities: 1_000_000,
        totalNetAssetsUnrestricted: 10_000_000,
        totalNetAssetsRestricted: 7_000_000,
        totalNetAssets: 17_000_000,
        isBalanced: true,
      }),
    getIsak35ActivityReport: async (query) =>
      Result.ok({
        startDate: query.startDate,
        endDate: query.endDate,
        unrestricted: {
          restrictionType: "UNRESTRICTED",
          revenues: [
            {
              accountCode: "4101",
              accountName: "Infak Jumat",
              amount: 2_500_000,
            },
          ],
          expenses: [
            {
              accountCode: "5101",
              accountName: "Listrik & Kebersihan",
              amount: 1_500_000,
            },
          ],
          totalRevenue: 2_500_000,
          totalExpense: 1_500_000,
          netChange: 1_000_000,
        },
        restricted: {
          restrictionType: "RESTRICTED",
          revenues: [
            {
              accountCode: "4201",
              accountName: "Donasi Yatim",
              amount: 2_000_000,
            },
          ],
          expenses: [],
          totalRevenue: 2_000_000,
          totalExpense: 0,
          netChange: 2_000_000,
        },
        totalRevenue: 4_500_000,
        totalExpense: 1_500_000,
        totalNetChange: 3_000_000,
      }),
    exportReportPdf: async (query) =>
      Result.ok({
        bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]),
        contentType: "application/pdf",
        filename: `laporan-${query.type}-${query.startDate}-sd-${query.endDate}.pdf`,
      }),
  };
}

describe("Blackbox Fase 3 — Kampanye QRIS, Laporan ISAK 35, & Export CSV/PDF", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1. Pembuatan Kampanye & Checkout QRIS: TREASURER 201, AUDITOR 403, publik checkout QRIS 201, float/nol 400", async () => {
    // Arrange
    const { repo, recordedIdempotencyKeys } = createInMemoryDonationRepo();
    const controller = new DonationController({
      paginateCampaignsUseCase: new PaginateCampaignsUseCase(repo),
      createCampaignUseCase: new CreateCampaignUseCase(repo),
      updateCampaignStatusUseCase: new UpdateCampaignStatusUseCase(repo),
      paginateDonationsUseCase: new PaginateDonationsUseCase(repo),
      createDonationCheckoutUseCase: new CreateDonationCheckoutUseCase(repo),
      getDonationStatusUseCase: new GetDonationStatusUseCase(repo),
      donationRepository: repo,
    });

    // Act 1: TREASURER membuat kampanye -> 201
    getAuthContextMock.mockResolvedValueOnce({
      userId: "treasurer-1",
      role: "TREASURER",
      tenantId: "tenant-1",
      accessToken: "jwt-tr",
    });
    const createCampRes = await controller.createCampaign(
      new Request("http://localhost/api/campaigns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "idem-camp-bb-1",
        },
        body: JSON.stringify({
          fundId: UUID_FUND,
          title: "Pembangunan Tempat Wudhu",
          slug: "tempat-wudhu-2026",
          targetAmount: 30_000_000,
          startDate: "2026-12-01",
        }),
      }),
    );
    const createdCampBody = (await createCampRes.json()) as {
      data: { id: string; slug: string };
    };

    // Act 2: Daftar kampanye menampilkan kampanye baru
    const listCampRes = await controller.paginateCampaigns(
      new Request("http://localhost/api/campaigns"),
    );
    const listCampBody = (await listCampRes.json()) as {
      data: Array<{ id: string }>;
    };

    // Act 3: AUDITOR mencoba membuat kampanye -> 403
    getAuthContextMock.mockResolvedValueOnce({
      userId: "auditor-1",
      role: "AUDITOR",
      tenantId: "tenant-1",
      accessToken: "jwt-aud",
    });
    const auditorCreateRes = await controller.createCampaign(
      new Request("http://localhost/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fundId: UUID_FUND,
          title: "Kampanye Tidak Sah",
          targetAmount: 10_000_000,
          startDate: "2026-12-01",
        }),
      }),
    );

    // Act 4: Jamaah publik submit donasi QRIS valid -> 201 + qrString + PENDING
    const checkoutRes = await controller.createDonationCheckout(
      new Request("http://localhost/api/donations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "idem-qris-bb-1",
        },
        body: JSON.stringify({
          campaignId: createdCampBody.data.id,
          donorName: "Hamba Allah",
          isAnonymous: true,
          amount: 100_000,
          paymentMethod: "QRIS",
        }),
      }),
    );
    const checkoutBody = (await checkoutRes.json()) as {
      data: { status: string; qrString: string | null };
    };

    // Act 5: Nominal desimal & nol -> 400
    const floatCheckoutRes = await controller.createDonationCheckout(
      new Request("http://localhost/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: createdCampBody.data.id,
          donorName: "Budi",
          amount: 50_000.75,
          paymentMethod: "QRIS",
        }),
      }),
    );
    const zeroCheckoutRes = await controller.createDonationCheckout(
      new Request("http://localhost/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: createdCampBody.data.id,
          donorName: "Budi",
          amount: 0,
          paymentMethod: "QRIS",
        }),
      }),
    );

    // Assert
    expect(createCampRes.status).toBe(201);
    expect(
      listCampBody.data.some((c) => c.id === createdCampBody.data.id),
    ).toBe(true);
    expect(auditorCreateRes.status).toBe(403);
    expect(checkoutRes.status).toBe(201);
    expect(checkoutBody.data.status).toBe("PENDING");
    expect(checkoutBody.data.qrString).toBeTruthy();
    expect(recordedIdempotencyKeys).toContain("idem-qris-bb-1");
    expect(floatCheckoutRes.status).toBe(400);
    expect(zeroCheckoutRes.status).toBe(400);
  });

  it("2. Verifikasi Laporan Jumat & ISAK 35: AUDITOR/TREASURER 200 dengan pemisahan dana; endDate < startDate -> 400", async () => {
    // Arrange
    const reportRepo = createStaticReportRepo();
    const controller = new ReportController({
      getFridayCashReportUseCase: new GetFridayCashReportUseCase(reportRepo),
      getIsak35PositionReportUseCase: new GetIsak35PositionReportUseCase(
        reportRepo,
      ),
      getIsak35ActivityReportUseCase: new GetIsak35ActivityReportUseCase(
        reportRepo,
      ),
      exportReportCsvUseCase: new ExportReportCsvUseCase(reportRepo),
      exportReportPdfUseCase: new ExportReportPdfUseCase(reportRepo),
    });

    getAuthContextMock.mockResolvedValue({
      userId: "auditor-1",
      role: "AUDITOR",
      tenantId: "tenant-1",
      accessToken: "jwt-aud",
    });

    // Act
    const fridayRes = await controller.getFridayCashReport(
      new Request(
        "http://localhost/api/reports/friday?startDate=2026-12-10&endDate=2026-12-17",
      ),
    );
    const positionRes = await controller.getIsak35PositionReport(
      new Request(
        "http://localhost/api/reports/isak35/position?startDate=2026-12-01&endDate=2026-12-17",
      ),
    );
    const activityRes = await controller.getIsak35ActivityReport(
      new Request(
        "http://localhost/api/reports/isak35/activity?startDate=2026-12-01&endDate=2026-12-17",
      ),
    );
    const invalidDateRes = await controller.getIsak35ActivityReport(
      new Request(
        "http://localhost/api/reports/isak35/activity?startDate=2026-12-20&endDate=2026-12-01",
      ),
    );

    const fridayBody = (await fridayRes.json()) as {
      data: { funds: Array<{ restrictionType: string }> };
    };
    const posBody = (await positionRes.json()) as {
      data: {
        isBalanced: boolean;
        totalNetAssetsUnrestricted: number;
        totalNetAssetsRestricted: number;
      };
    };
    const actBody = (await activityRes.json()) as {
      data: {
        unrestricted: { restrictionType: string };
        restricted: { restrictionType: string };
      };
    };

    // Assert
    expect(fridayRes.status).toBe(200);
    expect(fridayBody.data.funds.map((f) => f.restrictionType)).toEqual([
      "UNRESTRICTED",
      "RESTRICTED",
    ]);
    expect(positionRes.status).toBe(200);
    expect(posBody.data.isBalanced).toBe(true);
    expect(posBody.data.totalNetAssetsUnrestricted).toBe(10_000_000);
    expect(posBody.data.totalNetAssetsRestricted).toBe(7_000_000);
    expect(activityRes.status).toBe(200);
    expect(actBody.data.unrestricted.restrictionType).toBe("UNRESTRICTED");
    expect(actBody.data.restricted.restrictionType).toBe("RESTRICTED");
    expect(invalidDateRes.status).toBe(400);
  });

  it("3. Download File Export CSV (UTF-8 BOM) & PDF (/api/reports/export)", async () => {
    // Arrange
    const reportRepo = createStaticReportRepo();
    const controller = new ReportController({
      getFridayCashReportUseCase: new GetFridayCashReportUseCase(reportRepo),
      getIsak35PositionReportUseCase: new GetIsak35PositionReportUseCase(
        reportRepo,
      ),
      getIsak35ActivityReportUseCase: new GetIsak35ActivityReportUseCase(
        reportRepo,
      ),
      exportReportCsvUseCase: new ExportReportCsvUseCase(reportRepo),
      exportReportPdfUseCase: new ExportReportPdfUseCase(reportRepo),
    });

    getAuthContextMock.mockResolvedValue({
      userId: "treasurer-1",
      role: "TREASURER",
      tenantId: "tenant-1",
      accessToken: "jwt-tr",
    });

    // Act
    const csvRes = await controller.exportReport(
      new Request(
        "http://localhost/api/reports/export?type=friday&format=csv&startDate=2026-12-10&endDate=2026-12-17",
      ),
    );
    const csvBytes = new Uint8Array(await csvRes.arrayBuffer());
    const csvText = new TextDecoder("utf-8", { ignoreBOM: true }).decode(
      csvBytes,
    );

    const pdfRes = await controller.exportReport(
      new Request(
        "http://localhost/api/reports/export?type=position&format=pdf&startDate=2026-12-01&endDate=2026-12-17",
      ),
    );
    const pdfBytes = new Uint8Array(await pdfRes.arrayBuffer());

    // Assert
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(csvRes.headers.get("Content-Disposition")).toContain("attachment");
    expect(csvRes.headers.get("Cache-Control")).toBe("private, no-store");
    // UTF-8 BOM bytes: EF BB BF
    expect(Array.from(csvBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    expect(csvText.startsWith("\uFEFF")).toBe(true);
    expect(csvText).toContain("Dana Operasional Masjid");

    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("Content-Type")).toBe("application/pdf");
    expect(pdfRes.headers.get("Cache-Control")).toBe("private, no-store");
    expect(new TextDecoder().decode(pdfBytes.slice(0, 4))).toBe("%PDF");
  });
});
