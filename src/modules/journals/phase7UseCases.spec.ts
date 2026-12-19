import { describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { CreateFundUseCase } from "@/modules/funds/application/usecases/CreateFundUseCase";
import { UpdateFundUseCase } from "@/modules/funds/application/usecases/UpdateFundUseCase";
import { FundEntity } from "@/modules/funds/domain/entities/FundEntity";
import type { IFundRepository } from "@/modules/funds/domain/interfaces/IFundRepository";
import { CreateJournalUseCase } from "@/modules/journals/application/usecases/CreateJournalUseCase";
import { ListFiscalPeriodsUseCase } from "@/modules/journals/application/usecases/ListFiscalPeriodsUseCase";
import { RejectJournalUseCase } from "@/modules/journals/application/usecases/RejectJournalUseCase";
import { SubmitDraftJournalUseCase } from "@/modules/journals/application/usecases/SubmitDraftJournalUseCase";
import { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";
import { JournalLineEntity } from "@/modules/journals/domain/entities/JournalLineEntity";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { Money } from "@/modules/journals/domain/value-objects/Money";
import { rejectJournalSchema } from "@/modules/journals/infrastructure/validators/journal.validator";
import { GetAdoptionStatsUseCase } from "@/modules/mosques/application/usecases/GetAdoptionStatsUseCase";
import { RequestSubscriptionUpgradeUseCase } from "@/modules/mosques/application/usecases/RequestSubscriptionUpgradeUseCase";
import { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueSlug } from "@/modules/mosques/domain/value-objects/MosqueSlug";

const TENANT_ID = "01950000-0000-7000-8000-000000000001";
const FUND_ID = "01950000-0000-7000-8000-000000000010";
const CASH_ACC_ID = "01950000-0000-7000-8000-000000000020";
const EXP_ACC_ID = "01950000-0000-7000-8000-000000000030";
const JOURNAL_ID = "01950000-0000-7000-8000-000000000099";

function makeSampleJournal(
  status: "DRAFT" | "PENDING_APPROVAL" | "POSTED" | "REJECTED",
  rejectionReason: string | null = null,
): JournalEntryEntity {
  const amount = Money.create(500_000).getValue();
  const zero = Money.zero();
  return JournalEntryEntity.create({
    id: JOURNAL_ID,
    entryNumber: "JRN-2026-0001",
    transactionDate: new Date("2026-12-18T00:00:00.000Z"),
    description: "Pembelian karpet musholla",
    sourceType: "EXPENSE",
    status,
    rejectionReason,
    lines: [
      JournalLineEntity.create({
        id: "l1",
        accountId: EXP_ACC_ID,
        fundId: FUND_ID,
        debit: amount,
        credit: zero,
      }),
      JournalLineEntity.create({
        id: "l2",
        accountId: CASH_ACC_ID,
        fundId: FUND_ID,
        debit: zero,
        credit: amount,
      }),
    ],
  });
}

function makeJournalRepo(): IJournalRepository {
  return {
    paginate: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(async (payload) =>
      Result.ok(
        makeSampleJournal(payload.status === "DRAFT" ? "DRAFT" : "POSTED"),
      ),
    ),
    approve: vi.fn(async () => Result.ok(makeSampleJournal("POSTED"))),
    submitDraft: vi.fn(async () => Result.ok(makeSampleJournal("POSTED"))),
    reject: vi.fn(async (_id, reason) =>
      Result.ok(makeSampleJournal("REJECTED", reason)),
    ),
    reverse: vi.fn(),
    closeFiscalPeriod: vi.fn(),
    listFiscalPeriods: vi.fn(async () =>
      Result.ok([
        {
          id: "p-1",
          year: 2026,
          month: 11,
          status: "CLOSED" as const,
          closedAt: "2026-12-01T00:00:00.000Z",
          closedBy: "owner-1",
          notes: "Selesai audit November",
        },
      ]),
    ),
  };
}

describe("Fase 7 — Unit Tests UseCases & Policies (Triple-A)", () => {
  describe("RejectJournalUseCase & rejectJournalSchema", () => {
    it("menolak alasan kurang dari 5 karakter di rejectJournalSchema", () => {
      // Arrange & Act
      const parsed = rejectJournalSchema.safeParse({ reason: "No" });

      // Assert
      expect(parsed.success).toBe(false);
    });

    it("mengizinkan OWNER menolak jurnal dengan alasan valid", async () => {
      // Arrange
      const repo = makeJournalRepo();
      const useCase = new RejectJournalUseCase(repo);

      // Act
      const res = await useCase.execute({
        context: { userId: "owner-1", tenantId: TENANT_ID, role: "OWNER" },
        id: JOURNAL_ID,
        reason: "Nominal tidak sesuai nota asli",
      });

      // Assert
      expect(res.isSuccess).toBe(true);
      expect(res.getValue().status).toBe("REJECTED");
      expect(res.getValue().rejectionReason).toBe(
        "Nominal tidak sesuai nota asli",
      );
    });

    it.each([
      "TREASURER",
      "AUDITOR",
      "STAFF",
      "ADMIN_LTMNU",
    ] as const)("menolak %s dengan 403 saat mencoba reject jurnal", async (role) => {
      // Arrange
      const useCase = new RejectJournalUseCase(makeJournalRepo());

      // Act
      const res = await useCase.execute({
        context: { userId: "u-1", tenantId: TENANT_ID, role },
        id: JOURNAL_ID,
        reason: "Alasan penolakan tidak berwenang",
      });

      // Assert
      expect(res.isFailure).toBe(true);
      expect(res.getError().statusCode).toBe(403);
    });
  });

  describe("CreateJournalUseCase (Aturan DRAFT STAFF) & SubmitDraftJournalUseCase", () => {
    const baseDto = {
      transactionDate: "2026-12-18",
      description: "Catatan harian infaq",
      transactionType: "INCOME" as const,
      amount: 250_000,
      fundId: FUND_ID,
      cashAccountId: CASH_ACC_ID,
      counterAccountId: EXP_ACC_ID,
    };

    it("mengizinkan STAFF membuat jurnal saat status === 'DRAFT'", async () => {
      // Arrange
      const useCase = new CreateJournalUseCase(makeJournalRepo());

      // Act
      const res = await useCase.execute({
        context: { userId: "staff-1", tenantId: TENANT_ID, role: "STAFF" },
        dto: { ...baseDto, status: "DRAFT" },
      });

      // Assert
      expect(res.isSuccess).toBe(true);
      expect(res.getValue().status).toBe("DRAFT");
    });

    it("menolak STAFF dengan 403 saat mencoba posting langsung tanpa status DRAFT", async () => {
      // Arrange
      const useCase = new CreateJournalUseCase(makeJournalRepo());

      // Act
      const res = await useCase.execute({
        context: { userId: "staff-1", tenantId: TENANT_ID, role: "STAFF" },
        dto: baseDto,
      });

      // Assert
      expect(res.isFailure).toBe(true);
      expect(res.getError().statusCode).toBe(403);
      expect(res.getError().code).toBe("ERR_FORBIDDEN_STAFF_DIRECT_POST");
    });

    it("mengizinkan TREASURER dan OWNER memposting draft, menolak STAFF & AUDITOR", async () => {
      // Arrange
      const useCase = new SubmitDraftJournalUseCase(makeJournalRepo());

      // Act
      const treasurerRes = await useCase.execute({
        context: { userId: "tr-1", tenantId: TENANT_ID, role: "TREASURER" },
        id: JOURNAL_ID,
      });
      const staffRes = await useCase.execute({
        context: { userId: "st-1", tenantId: TENANT_ID, role: "STAFF" },
        id: JOURNAL_ID,
      });
      const auditorRes = await useCase.execute({
        context: { userId: "au-1", tenantId: TENANT_ID, role: "AUDITOR" },
        id: JOURNAL_ID,
      });

      // Assert
      expect(treasurerRes.isSuccess).toBe(true);
      expect(staffRes.isFailure).toBe(true);
      expect(staffRes.getError().statusCode).toBe(403);
      expect(auditorRes.isFailure).toBe(true);
      expect(auditorRes.getError().statusCode).toBe(403);
    });
  });

  describe("ListFiscalPeriodsUseCase, CreateFundUseCase, & UpdateFundUseCase", () => {
    it("mengizinkan OWNER/AUDITOR membaca riwayat tutup buku dan menolak STAFF", async () => {
      // Arrange
      const useCase = new ListFiscalPeriodsUseCase(makeJournalRepo());

      // Act
      const auditorRes = await useCase.execute({
        context: { userId: "au-1", tenantId: TENANT_ID, role: "AUDITOR" },
      });
      const staffRes = await useCase.execute({
        context: { userId: "st-1", tenantId: TENANT_ID, role: "STAFF" },
      });

      // Assert
      expect(auditorRes.isSuccess).toBe(true);
      expect(auditorRes.getValue()).toHaveLength(1);
      expect(staffRes.isFailure).toBe(true);
      expect(staffRes.getError().statusCode).toBe(403);
    });

    it("mengizinkan TREASURER membuat & memperbarui pos dana, menolak AUDITOR", async () => {
      // Arrange
      const fundEntity = FundEntity.create({
        id: FUND_ID,
        code: "QURBAN",
        name: "Dana Qurban",
        restrictionType: "RESTRICTED",
        balance: Money.zero(),
        isActive: true,
      });
      const fundRepo: IFundRepository = {
        paginate: vi.fn(),
        getById: vi.fn(),
        getSummary: vi.fn(),
        create: vi.fn(async () => Result.ok(fundEntity)),
        update: vi.fn(async () => Result.ok(fundEntity)),
      };
      const createUC = new CreateFundUseCase(fundRepo);
      const updateUC = new UpdateFundUseCase(fundRepo);

      // Act
      const createOk = await createUC.execute({
        context: { userId: "tr-1", tenantId: TENANT_ID, role: "TREASURER" },
        dto: {
          code: "QURBAN",
          name: "Dana Qurban",
          restrictionType: "RESTRICTED",
        },
      });
      const updateFail = await updateUC.execute({
        context: { userId: "au-1", tenantId: TENANT_ID, role: "AUDITOR" },
        id: FUND_ID,
        dto: { isActive: false },
      });

      // Assert
      expect(createOk.isSuccess).toBe(true);
      expect(createOk.getValue().code).toBe("QURBAN");
      expect(updateFail.isFailure).toBe(true);
      expect(updateFail.getError().statusCode).toBe(403);
    });
  });

  describe("GetAdoptionStatsUseCase & RequestSubscriptionUpgradeUseCase", () => {
    function makeMosqueRepo(): IMosqueRepository {
      const m1 = MosqueEntity.create({
        id: TENANT_ID,
        name: "Masjid Al-Ikhlas",
        slug: MosqueSlug.create("masjid-al-ikhlas").getValue(),
        region: "Karang Timur, Karang Tengah",
        status: "ACTIVE",
        subscriptionStatus: "ACTIVE",
        publicTransparencyEnabled: true,
        approvalThreshold: 1_000_000,
        timezone: "Asia/Jakarta",
        version: 1,
      });
      const m2 = MosqueEntity.create({
        id: "01950000-0000-7000-8000-000000000002",
        name: "Musholla Al-Huda",
        slug: MosqueSlug.create("musholla-al-huda").getValue(),
        region: "Sudimara, Ciledug",
        status: "PENDING",
        subscriptionStatus: "INACTIVE",
        publicTransparencyEnabled: false,
        approvalThreshold: 1_000_000,
        timezone: "Asia/Jakarta",
        version: 1,
      });

      return {
        getMyMosqueProfile: vi.fn(),
        updateMyMosqueProfile: vi.fn(),
        getById: vi.fn(),
        updateById: vi.fn(),
        paginate: vi.fn(async () =>
          Result.ok({
            items: [m1, m2],
            pagination: createPaginationMeta(1, 200, 2),
          }),
        ),
        requestSubscriptionUpgrade: vi.fn(async (dto) =>
          Result.ok({
            requestId: "req-upg-1",
            targetPlan: dto.targetPlan,
            status: "REQUESTED" as const,
            requestedAt: "2026-12-18T00:00:00.000Z",
            message: "Upgrade diajukan",
          }),
        ),
      };
    }

    it("menghitung statistik adopsi per kecamatan untuk ADMIN_LTMNU dan menolak OWNER", async () => {
      // Arrange
      const useCase = new GetAdoptionStatsUseCase(makeMosqueRepo());

      // Act
      const okRes = await useCase.execute({
        context: { userId: "admin-1", role: "ADMIN_LTMNU" },
      });
      const deniedRes = await useCase.execute({
        context: { userId: "owner-1", tenantId: TENANT_ID, role: "OWNER" },
      });

      // Assert
      expect(okRes.isSuccess).toBe(true);
      const stats = okRes.getValue();
      expect(stats.totalTenants).toBe(2);
      expect(stats.activeTenants).toBe(1);
      expect(stats.overallAdoptionPercent).toBe(50);
      expect(stats.districts).toHaveLength(2);
      expect(deniedRes.isFailure).toBe(true);
      expect(deniedRes.getError().statusCode).toBe(403);
    });

    it("mengizinkan OWNER mengajukan upgrade paket dan menolak TREASURER / SUPER_ADMIN", async () => {
      // Arrange
      const useCase = new RequestSubscriptionUpgradeUseCase(makeMosqueRepo());

      // Act
      const ownerRes = await useCase.execute({
        context: { userId: "owner-1", tenantId: TENANT_ID, role: "OWNER" },
        dto: { targetPlan: "PRO", notes: "Aktifkan custom domain" },
      });
      const treasurerRes = await useCase.execute({
        context: { userId: "tr-1", tenantId: TENANT_ID, role: "TREASURER" },
        dto: { targetPlan: "PRO" },
      });
      const superAdminRes = await useCase.execute({
        context: { userId: "sa-1", role: "SUPER_ADMIN" },
        dto: { targetPlan: "ENTERPRISE" },
      });

      // Assert
      expect(ownerRes.isSuccess).toBe(true);
      expect(ownerRes.getValue().targetPlan).toBe("PRO");
      expect(treasurerRes.isFailure).toBe(true);
      expect(treasurerRes.getError().statusCode).toBe(403);
      expect(superAdminRes.isFailure).toBe(true);
      expect(superAdminRes.getError().statusCode).toBe(403);
    });
  });
});
