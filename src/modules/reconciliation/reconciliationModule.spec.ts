import { afterEach, describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { Money } from "@/core/domain/Money";
import { ApiError } from "@/core/errors/ApiError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import { AutoMatchBankTransactionsUseCase } from "@/modules/reconciliation/application/usecases/AutoMatchBankTransactionsUseCase";
import { ListBankTransactionsUseCase } from "@/modules/reconciliation/application/usecases/ListBankTransactionsUseCase";
import { MatchBankTransactionUseCase } from "@/modules/reconciliation/application/usecases/MatchBankTransactionUseCase";
import { UploadBankStatementUseCase } from "@/modules/reconciliation/application/usecases/UploadBankStatementUseCase";
import { BankTransactionEntity } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";
import type { IReconciliationRepository } from "@/modules/reconciliation/domain/interfaces/IReconciliationRepository";
import { BankTransactionMapper } from "@/modules/reconciliation/domain/mappers/BankTransactionMapper";
import { BankStatementCsvParser } from "@/modules/reconciliation/domain/parsers/BankStatementCsvParser";
import { ReconciliationAuthorizationPolicy } from "@/modules/reconciliation/domain/policies/ReconciliationAuthorizationPolicy";
import { ReconciliationController } from "@/modules/reconciliation/infrastructure/http/ReconciliationController";
import { ReconciliationRepository } from "@/modules/reconciliation/infrastructure/repo/ReconciliationRepository";
import * as AuthContextModule from "@/security/AuthContext";
import { getSidebarMenu } from "@/security/sidebar/getSidebarMenu";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";
const JOURNAL_UUID = "550e8400-e29b-41d4-a716-446655440001";

const OWNER_CTX: AuthorizationContext = {
  userId: "user-owner",
  tenantId: VALID_UUID,
  role: "OWNER",
  tenantStatus: "ACTIVE",
  subscriptionStatus: "ACTIVE",
};

const TREASURER_CTX: AuthorizationContext = {
  userId: "user-treasurer",
  tenantId: VALID_UUID,
  role: "TREASURER",
  tenantStatus: "ACTIVE",
  subscriptionStatus: "ACTIVE",
};

function createSampleEntity(
  overrides: Partial<
    ConstructorParameters<typeof BankTransactionEntity>[0]
  > = {},
): BankTransactionEntity {
  return new BankTransactionEntity({
    id: VALID_UUID,
    tenantId: VALID_UUID,
    transactionDate: "2026-12-18",
    amount: Money.create(1_500_000).getValue(),
    description: "Transfer Infaq Jumat Jamaah",
    referenceCode: "TRF-001",
    status: "PENDING",
    matchConfidence: null,
    matchedJournalId: null,
    ...overrides,
  });
}

function createMockRepo(): IReconciliationRepository {
  return {
    listTransactions: vi.fn(),
    uploadStatement: vi.fn(),
    matchTransaction: vi.fn(),
    autoMatch: vi.fn(),
  };
}

describe("BankStatementCsvParser (Triple-A)", () => {
  it("mem-parsing CSV valid dengan UTF-8 BOM, format Rupiah, tanda kutip, dan tanggal DD/MM/YYYY", () => {
    // Arrange
    const csv = [
      "\uFEFFtanggal,keterangan,nominal,referensi",
      '18/12/2026,"Infaq Jumat, Blok A","Rp 1.500.000",TRF-001',
      '2026-12-19,Donasi Pembangunan,"2,250,000.00",TRF-002',
    ].join("\n");

    // Act
    const result = BankStatementCsvParser.parse(csv);

    // Assert
    expect(result.isSuccess).toBe(true);
    const rows = result.getValue();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      transactionDate: "2026-12-18",
      amount: 1_500_000,
      description: "Infaq Jumat, Blok A",
      referenceCode: "TRF-001",
    });
    expect(rows[1]).toEqual({
      transactionDate: "2026-12-19",
      amount: 2_250_000,
      description: "Donasi Pembangunan",
      referenceCode: "TRF-002",
    });
  });

  it("mendukung pemisah titik koma (;) dan kolom referensi opsional", () => {
    // Arrange
    const csv = [
      "date;description;amount",
      "2026-12-18;Setoran Tunai Kotak Amal;500000",
    ].join("\r\n");

    // Act
    const result = BankStatementCsvParser.parse(csv);

    // Assert
    expect(result.isSuccess).toBe(true);
    expect(result.getValue()[0]).toEqual({
      transactionDate: "2026-12-18",
      amount: 500_000,
      description: "Setoran Tunai Kotak Amal",
      referenceCode: null,
    });
  });

  it("menolak CSV kosong, header tidak lengkap, kolom tidak cocok, tanggal invalid, dan nominal desimal/negatif", () => {
    // Arrange
    const invalidCsvCases = [
      "",
      "tanggal,keterangan,nominal",
      "kolom_a,kolom_b\n1,2",
      "tanggal,keterangan,nominal\n2026-12-18,Infaq",
      "tanggal,keterangan,nominal\n2026-02-30,Tanggal salah,100000",
      "tanggal,keterangan,nominal\n2026-12-18,,100000",
      "tanggal,keterangan,nominal\n2026-12-18,Desimal,1500.75",
      "tanggal,keterangan,nominal\n2026-12-18,Negatif,-50000",
      "tanggal,keterangan,nominal\n2026-12-18,Nol,0",
      "tanggal,keterangan,nominal\n2026-12-18,Kosong,",
      'tanggal,keterangan,nominal\n2026-12-18,Bad"Quote,100000',
      'tanggal,keterangan,nominal\n2026-12-18,"Kutipan tidak tutup,100000',
    ];

    // Act & Assert
    for (const csv of invalidCsvCases) {
      const result = BankStatementCsvParser.parse(csv);
      expect(result.isFailure).toBe(true);
      expect(result.getError().code).toBe("ERR_INVALID_BANK_CSV");
    }
  });
});

describe("ReconciliationAuthorizationPolicy & Sidebar (Triple-A)", () => {
  it("mengizinkan OWNER dan TREASURER terverifikasi & berlangganan aktif", () => {
    // Arrange & Act & Assert
    for (const ctx of [OWNER_CTX, TREASURER_CTX]) {
      expect(ReconciliationAuthorizationPolicy.canList(ctx).isSuccess).toBe(
        true,
      );
      expect(ReconciliationAuthorizationPolicy.canUpload(ctx).isSuccess).toBe(
        true,
      );
      expect(ReconciliationAuthorizationPolicy.canMatch(ctx).isSuccess).toBe(
        true,
      );
      expect(
        ReconciliationAuthorizationPolicy.canAutoMatch(ctx).isSuccess,
      ).toBe(true);
    }
  });

  it("menolak unauthenticated (401), SUPER_ADMIN, ADMIN_LTMNU, AUDITOR, STAFF, tanpa tenantId, dan belum aktif/berlangganan (403)", () => {
    // Arrange
    const unauth = ReconciliationAuthorizationPolicy.canUpload(null);
    const forbiddenRoles = [
      "SUPER_ADMIN",
      "ADMIN_LTMNU",
      "AUDITOR",
      "STAFF",
    ] as const;

    // Act & Assert — 401
    expect(unauth.isFailure).toBe(true);
    expect(unauth.getError().statusCode).toBe(401);

    // Act & Assert — 403 role terlarang
    for (const role of forbiddenRoles) {
      const ctx: AuthorizationContext = {
        userId: `u-${role}`,
        tenantId: VALID_UUID,
        role,
      };
      const res = ReconciliationAuthorizationPolicy.canUpload(ctx);
      expect(res.isFailure).toBe(true);
      expect(res.getError().statusCode).toBe(403);
      expect(res.getError().code).toBe("ERR_FORBIDDEN_RECONCILIATION");
    }

    // Act & Assert — missing tenantId, PENDING, INACTIVE subscription
    expect(
      ReconciliationAuthorizationPolicy.canMatch({
        userId: "u-1",
        role: "OWNER",
      }).getError().code,
    ).toBe("ERR_TENANT_CONTEXT_MISSING");

    expect(
      ReconciliationAuthorizationPolicy.canMatch({
        ...OWNER_CTX,
        tenantStatus: "PENDING",
      }).getError().code,
    ).toBe("ERR_TENANT_NOT_VERIFIED");

    expect(
      ReconciliationAuthorizationPolicy.canMatch({
        ...OWNER_CTX,
        subscriptionStatus: "INACTIVE",
      }).getError().code,
    ).toBe("ERR_FINANCE_SUBSCRIPTION_REQUIRED");
  });

  it("menampilkan menu /dashboard/reconciliation di sidebar HANYA untuk OWNER & TREASURER", () => {
    // Arrange & Act
    const ownerHrefs = getSidebarMenu("OWNER", true, true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const treasurerHrefs = getSidebarMenu("TREASURER", true, true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const auditorHrefs = getSidebarMenu("AUDITOR", true, true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const staffHrefs = getSidebarMenu("STAFF", true, true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const superAdminHrefs = getSidebarMenu("SUPER_ADMIN", true, true)
      .flatMap((g) => g.items)
      .map((i) => i.href);

    // Assert
    expect(ownerHrefs).toContain("/dashboard/reconciliation");
    expect(treasurerHrefs).toContain("/dashboard/reconciliation");
    expect(auditorHrefs).not.toContain("/dashboard/reconciliation");
    expect(staffHrefs).not.toContain("/dashboard/reconciliation");
    expect(superAdminHrefs).not.toContain("/dashboard/reconciliation");
  });
});

describe("Reconciliation UseCases, Repository, & Controller (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("UploadBankStatementUseCase mem-parsing CSV dan meneruskan rows ke repository dengan Idempotency-Key", async () => {
    // Arrange
    const repo = createMockRepo();
    vi.mocked(repo.uploadStatement).mockResolvedValue(
      Result.ok({
        importedCount: 1,
        skippedCount: 0,
        items: [createSampleEntity()],
      }),
    );
    const useCase = new UploadBankStatementUseCase(repo);

    // Act
    const res = await useCase.execute({
      context: TREASURER_CTX,
      dto: {
        fileName: "mutasi-desember.csv",
        csvContent:
          "tanggal,keterangan,nominal\n2026-12-18,Infaq Jumat,1500000",
      },
      idempotencyKey: "idem-rec-001",
    });

    // Assert
    expect(res.isSuccess).toBe(true);
    expect(res.getValue().importedCount).toBe(1);
    expect(res.getValue().items[0].formattedAmount).toBe("Rp 1.500.000");
    expect(repo.uploadStatement).toHaveBeenCalledWith(
      expect.objectContaining({
        fileName: "mutasi-desember.csv",
        rows: [
          {
            transactionDate: "2026-12-18",
            amount: 1_500_000,
            description: "Infaq Jumat",
            referenceCode: null,
          },
        ],
      }),
      "idem-rec-001",
    );
  });

  it("UploadBankStatementUseCase gagal sebelum memanggil repository jika CSV corrupt atau role AUDITOR", async () => {
    // Arrange
    const repo = createMockRepo();
    const useCase = new UploadBankStatementUseCase(repo);

    // Act
    const corruptRes = await useCase.execute({
      context: OWNER_CTX,
      dto: {
        fileName: "rusak.csv",
        csvContent: "tanggal,keterangan,nominal\n2026-12-18,Invalid,12.5",
      },
    });
    const forbiddenRes = await useCase.execute({
      context: { ...OWNER_CTX, role: "AUDITOR" },
      dto: {
        fileName: "valid.csv",
        csvContent: "tanggal,keterangan,nominal\n2026-12-18,Valid,100000",
      },
    });

    // Assert
    expect(corruptRes.isFailure).toBe(true);
    expect(corruptRes.getError().code).toBe("ERR_INVALID_BANK_CSV");
    expect(forbiddenRes.isFailure).toBe(true);
    expect(forbiddenRes.getError().statusCode).toBe(403);
    expect(repo.uploadStatement).not.toHaveBeenCalled();
  });

  it("ListBankTransactionsUseCase, MatchBankTransactionUseCase, dan AutoMatchBankTransactionsUseCase bekerja pada jalur positif & negatif", async () => {
    // Arrange
    const repo = createMockRepo();
    const entity = createSampleEntity({
      status: "RECONCILED",
      matchConfidence: 98,
      matchedJournalId: JOURNAL_UUID,
    });
    vi.mocked(repo.listTransactions).mockResolvedValue(
      Result.ok({
        items: [entity],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    );
    vi.mocked(repo.matchTransaction).mockResolvedValue(Result.ok(entity));
    vi.mocked(repo.autoMatch).mockResolvedValue(
      Result.ok({ matchedCount: 3, reconciledCount: 2, pendingCount: 1 }),
    );

    const listUc = new ListBankTransactionsUseCase(repo);
    const matchUc = new MatchBankTransactionUseCase(repo);
    const autoUc = new AutoMatchBankTransactionsUseCase(repo);

    // Act — Positif
    const listRes = await listUc.execute({
      context: OWNER_CTX,
      query: { page: 1, limit: 20, status: "RECONCILED" },
    });
    const matchRes = await matchUc.execute({
      context: TREASURER_CTX,
      transactionId: VALID_UUID,
      dto: { journalId: JOURNAL_UUID, markAsReconciled: true },
      idempotencyKey: "idem-match-1",
    });
    const autoRes = await autoUc.execute({
      context: OWNER_CTX,
      idempotencyKey: "idem-auto-1",
    });

    // Assert — Positif
    expect(listRes.isSuccess).toBe(true);
    expect(listRes.getValue().items[0].status).toBe("RECONCILED");
    expect(matchRes.isSuccess).toBe(true);
    expect(matchRes.getValue().matchedJournalId).toBe(JOURNAL_UUID);
    expect(autoRes.isSuccess).toBe(true);
    expect(autoRes.getValue().matchedCount).toBe(3);

    // Act & Assert — Negatif (upstream error & role STAFF)
    vi.mocked(repo.matchTransaction).mockResolvedValueOnce(
      Result.fail(new ApiError("Jurnal tidak ditemukan", { statusCode: 404 })),
    );
    const notFoundRes = await matchUc.execute({
      context: OWNER_CTX,
      transactionId: VALID_UUID,
      dto: { journalId: JOURNAL_UUID },
    });
    expect(notFoundRes.isFailure).toBe(true);
    expect(notFoundRes.getError().statusCode).toBe(404);

    const staffAutoRes = await autoUc.execute({
      context: { ...OWNER_CTX, role: "STAFF" },
    });
    expect(staffAutoRes.isFailure).toBe(true);
    expect(staffAutoRes.getError().statusCode).toBe(403);

    // Auth & repo failure branches for List, Match, Upload
    expect((await listUc.execute({ context: null, query: {} })).isFailure).toBe(
      true,
    );
    vi.mocked(repo.listTransactions).mockResolvedValueOnce(
      Result.fail(new ApiError("DB down", { statusCode: 503 })),
    );
    expect(
      (await listUc.execute({ context: OWNER_CTX, query: {} })).isFailure,
    ).toBe(true);
    expect(
      (
        await matchUc.execute({
          context: null,
          transactionId: VALID_UUID,
          dto: { journalId: JOURNAL_UUID },
        })
      ).isFailure,
    ).toBe(true);
    vi.mocked(repo.uploadStatement).mockResolvedValueOnce(
      Result.fail(new ApiError("Gateway error", { statusCode: 502 })),
    );
    const uploadUc = new UploadBankStatementUseCase(repo);
    expect(
      (
        await uploadUc.execute({
          context: OWNER_CTX,
          dto: {
            fileName: "m.csv",
            csvContent: "tanggal,keterangan,nominal\n2026-12-18,Infaq,100000",
          },
        })
      ).isFailure,
    ).toBe(true);

    // Unknown status & invalid amount fallback in BankTransactionMapper
    const fallbackMapped = BankTransactionMapper.toEntity({
      amount: "invalid",
      status: "UNKNOWN",
    });
    expect(fallbackMapped.status).toBe("PENDING");
    expect(fallbackMapped.amount.amount).toBe(0);
  });

  it("ReconciliationRepository meneruskan header Idempotency-Key dan menangani error jaringan", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      ...OWNER_CTX,
      accessToken: "jwt-owner",
    });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { matched_count: 2, reconciled_count: 1, pending_count: 0 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const repo = new ReconciliationRepository("http://127.0.0.1:2000");

    // Act — Positif
    const okRes = await repo.autoMatch("idem-key-xyz");

    // Assert — Positif
    expect(okRes.isSuccess).toBe(true);
    expect(okRes.getValue()).toEqual({
      matchedCount: 2,
      reconciledCount: 1,
      pendingCount: 0,
    });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(
      (init?.headers as Record<string, string>)[IDEMPOTENCY_KEY_HEADER],
    ).toBe("idem-key-xyz");

    // Act & Assert — Negatif network error
    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const netErr = await repo.listTransactions({ page: 1, limit: 10 });
    expect(netErr.isFailure).toBe(true);
    expect(netErr.getError().statusCode).toBe(503);
  });

  it("ReconciliationController menolak SUPER_ADMIN (403) dan memvalidasi payload match", async () => {
    // Arrange
    const repo = createMockRepo();
    const controller = new ReconciliationController({
      listTransactionsUseCase: new ListBankTransactionsUseCase(repo),
      uploadStatementUseCase: new UploadBankStatementUseCase(repo),
      matchTransactionUseCase: new MatchBankTransactionUseCase(repo),
      autoMatchUseCase: new AutoMatchBankTransactionsUseCase(repo),
    });

    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValueOnce({
      userId: "sa-1",
      role: "SUPER_ADMIN",
      accessToken: "jwt-sa",
    });

    // Act — SUPER_ADMIN ditolak 403
    const forbiddenRes = await controller.listTransactions(
      new Request("http://localhost/api/reconciliation"),
    );

    // Assert
    expect(forbiddenRes.status).toBe(403);

    // Act — OWNER dengan journalId invalid -> 400
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValueOnce({
      ...OWNER_CTX,
      accessToken: "jwt-owner",
    });
    const invalidMatchRes = await controller.matchTransaction(
      new Request(`http://localhost/api/reconciliation/${VALID_UUID}/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journalId: "bukan-uuid" }),
      }),
      { id: VALID_UUID },
    );

    // Assert
    expect(invalidMatchRes.status).toBe(400);

    // Mapper sanity check
    const mapped = BankTransactionMapper.toEntity({
      id: VALID_UUID,
      tenant_id: VALID_UUID,
      transaction_date: "2026-12-18",
      amount: "750000",
      description: "Infaq",
      status: "MATCHED",
      match_confidence: 95,
    });
    expect(mapped.amount.amount).toBe(750_000);
    expect(mapped.isMatchable()).toBe(true);
  });
});
