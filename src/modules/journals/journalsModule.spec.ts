// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { ApproveJournalUseCase } from "@/modules/journals/application/usecases/ApproveJournalUseCase";
import { CloseFiscalPeriodUseCase } from "@/modules/journals/application/usecases/CloseFiscalPeriodUseCase";
import { CreateJournalUseCase } from "@/modules/journals/application/usecases/CreateJournalUseCase";
import { GetJournalByIdUseCase } from "@/modules/journals/application/usecases/GetJournalByIdUseCase";
import { PaginateJournalsUseCase } from "@/modules/journals/application/usecases/PaginateJournalsUseCase";
import { ReverseJournalUseCase } from "@/modules/journals/application/usecases/ReverseJournalUseCase";
import type { BackendJournalPayload } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";
import { JournalLineEntity } from "@/modules/journals/domain/entities/JournalLineEntity";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";
import { JournalBalanceValidator } from "@/modules/journals/domain/validators/JournalBalanceValidator";
import { Money } from "@/modules/journals/domain/value-objects/Money";
import { JournalController } from "@/modules/journals/infrastructure/http/JournalController";
import { JournalRepository } from "@/modules/journals/infrastructure/repo/JournalRepository";
import {
  closeFiscalPeriodSchema,
  createJournalSchema,
  reverseJournalSchema,
} from "@/modules/journals/infrastructure/validators/journal.validator";

const { getAuthContextMock } = vi.hoisted(() => ({
  getAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  getAuthContext: getAuthContextMock,
}));

const UUID_JOURNAL = "11111111-1111-4111-8111-111111111111";
const UUID_FUND = "22222222-2222-4222-8222-222222222222";
const UUID_FUND_2 = "33333333-3333-4333-8333-333333333333";
const UUID_CASH = "44444444-4444-4444-8444-444444444444";
const UUID_COUNTER = "55555555-5555-4555-8555-555555555555";

function makeBackendJournal(
  overrides: Partial<BackendJournalPayload> = {},
): BackendJournalPayload {
  return {
    id: UUID_JOURNAL,
    entry_number: "JRN-2026-0001",
    transaction_date: "2026-12-17",
    description: "Infak Kotak Amal Jumat",
    source_type: "INCOME",
    status: "POSTED",
    receipt_document_id: null,
    reversed_entry_id: null,
    lines: [
      {
        account_id: UUID_CASH,
        fund_id: UUID_FUND,
        debit: 1_500_000,
        credit: 0,
        memo: "Kas masuk",
      },
      {
        account_id: UUID_COUNTER,
        fund_id: UUID_FUND,
        debit: 0,
        credit: 1_500_000,
        memo: "Pendapatan infak",
      },
    ],
    ...overrides,
  };
}

function makeDomainJournal(
  overrides: Partial<BackendJournalPayload> = {},
): JournalEntryEntity {
  return JournalMapper.toDomain(makeBackendJournal(overrides)).getValue();
}

function makeMockJournalRepo(
  overrides: Partial<IJournalRepository> = {},
): IJournalRepository {
  return {
    paginate: vi.fn(async () =>
      Result.ok({
        items: [makeDomainJournal()],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    ),
    getById: vi.fn(async () => Result.ok(makeDomainJournal())),
    create: vi.fn(async () => Result.ok(makeDomainJournal())),
    approve: vi.fn(async () =>
      Result.ok(makeDomainJournal({ status: "POSTED" })),
    ),
    reverse: vi.fn(async () =>
      Result.ok(
        makeDomainJournal({
          id: "99999999-9999-4999-8999-999999999999",
          source_type: "REVERSAL",
          reversed_entry_id: UUID_JOURNAL,
        }),
      ),
    ),
    closeFiscalPeriod: vi.fn(async (dto) =>
      Result.ok({
        year: dto.year,
        month: dto.month,
        closedAt: "2026-12-31T23:59:59Z",
        status: "CLOSED",
      }),
    ),
    ...overrides,
  };
}

describe("Journals Module (Unit Tests — Triple-A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  describe("JournalBalanceValidator", () => {
    it("accepts balanced double-entry lines (positive)", () => {
      // Arrange
      const l1 = JournalLineEntity.create({
        id: "l-1",
        accountId: UUID_CASH,
        fundId: UUID_FUND,
        debit: Money.create(500_000).getValue(),
        credit: Money.zero(),
      });
      const l2 = JournalLineEntity.create({
        id: "l-2",
        accountId: UUID_COUNTER,
        fundId: UUID_FUND,
        debit: Money.zero(),
        credit: Money.create(500_000).getValue(),
      });

      // Act
      const res = JournalBalanceValidator.validate([l1, l2]);

      // Assert
      expect(res.isSuccess).toBe(true);
    });

    it("rejects <2 lines, both debit+credit, zero line, and unbalanced totals (negative)", () => {
      // Arrange
      const validDebit = JournalLineEntity.create({
        id: "l-1",
        accountId: UUID_CASH,
        fundId: UUID_FUND,
        debit: Money.create(500_000).getValue(),
        credit: Money.zero(),
      });
      const bothFilled = JournalLineEntity.create({
        id: "l-2",
        accountId: UUID_CASH,
        fundId: UUID_FUND,
        debit: Money.create(100_000).getValue(),
        credit: Money.create(100_000).getValue(),
      });
      const zeroLine = JournalLineEntity.create({
        id: "l-3",
        accountId: UUID_COUNTER,
        fundId: UUID_FUND,
        debit: Money.zero(),
        credit: Money.zero(),
      });
      const smallerCredit = JournalLineEntity.create({
        id: "l-4",
        accountId: UUID_COUNTER,
        fundId: UUID_FUND,
        debit: Money.zero(),
        credit: Money.create(300_000).getValue(),
      });

      // Act & Assert
      expect(
        JournalBalanceValidator.validate([validDebit]).getError().code,
      ).toBe("ERR_MIN_JOURNAL_LINES");
      expect(
        JournalBalanceValidator.validate([bothFilled, validDebit]).getError()
          .code,
      ).toBe("ERR_INVALID_JOURNAL_LINE");
      expect(
        JournalBalanceValidator.validate([validDebit, zeroLine]).getError()
          .code,
      ).toBe("ERR_ZERO_JOURNAL_LINE");
      expect(
        JournalBalanceValidator.validate([validDebit, smallerCredit]).getError()
          .code,
      ).toBe("ERR_UNBALANCED_JOURNAL");
    });
  });

  describe("JournalAuthorizationPolicy & Entity", () => {
    it("enforces role permissions and strictly forbids deleting POSTED journals (positive & negative)", async () => {
      // Arrange
      const owner = { userId: "u-1", role: "OWNER", tenantId: "t-1" };
      const treasurer = { userId: "u-2", role: "TREASURER", tenantId: "t-1" };
      const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };
      const posted = makeDomainJournal({ status: "POSTED" });
      const reversed = makeDomainJournal({
        status: "POSTED",
        reversed_entry_id: "00000000-0000-4000-8000-000000000000",
      });
      const pending = makeDomainJournal({ status: "PENDING_APPROVAL" });

      // Act & Assert
      expect(
        (await JournalAuthorizationPolicy.canRead(auditor)).isSuccess,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canCreate(treasurer)).isSuccess,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canCreate(auditor)).isFailure,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canApprove(owner)).isSuccess,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canApprove(treasurer)).isFailure,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canClosePeriod(owner)).isSuccess,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canClosePeriod(treasurer)).isFailure,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canReverse(treasurer, posted))
          .isSuccess,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canReverse(treasurer, pending))
          .isFailure,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canReverse(treasurer, reversed))
          .isFailure,
      ).toBe(true);
      expect(
        (await JournalAuthorizationPolicy.canDelete(owner, posted)).isFailure,
      ).toBe(true);
      expect(posted.totalDebit().amount).toBe(1_500_000);
      expect(posted.totalCredit().amount).toBe(1_500_000);
      expect(
        JournalEntryEntity.create({
          id: "id-1",
          entryNumber: "JRN-1",
          transactionDate: new Date("2026-12-17"),
          description: "Test",
          sourceType: "INCOME",
          status: "DRAFT",
          lines: [],
        }).isPosted(),
      ).toBe(false);
    });
  });

  describe("JournalMapper & Validators", () => {
    it("maps backend payloads to domain & DTO and rejects invalid money values (positive & negative)", () => {
      // Arrange
      const validPayload = makeBackendJournal();
      const badDebitPayload = makeBackendJournal({
        lines: [
          {
            account_id: UUID_CASH,
            fund_id: UUID_FUND,
            debit: -100,
            credit: 0,
          },
        ],
      });
      const badCreditPayload = makeBackendJournal({
        lines: [
          {
            account_id: UUID_CASH,
            fund_id: UUID_FUND,
            debit: 0,
            credit: 12.5,
          },
        ],
      });

      // Act
      const domain = JournalMapper.toDomain(validPayload);
      const dto = JournalMapper.toResponseDTO(domain.getValue());

      // Assert
      expect(domain.isSuccess).toBe(true);
      expect(dto.formattedTotalAmount).toBe("Rp 1.500.000");
      expect(JournalMapper.toDomain(badDebitPayload).isFailure).toBe(true);
      expect(JournalMapper.toDomain(badCreditPayload).isFailure).toBe(true);

      // Validator positive & negative
      expect(
        createJournalSchema.safeParse({
          transactionDate: "2026-12-17",
          description: "Infak Jumat",
          transactionType: "INCOME",
          amount: 250_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_COUNTER,
        }).success,
      ).toBe(true);
      expect(
        createJournalSchema.safeParse({
          transactionDate: "not-a-date",
          description: "Ab",
          transactionType: "INCOME",
          amount: 100.5,
        }).success,
      ).toBe(false);
      expect(
        reverseJournalSchema.safeParse({ reason: "Salah input" }).success,
      ).toBe(true);
      expect(reverseJournalSchema.safeParse({ reason: "No" }).success).toBe(
        false,
      );
      expect(
        closeFiscalPeriodSchema.safeParse({ year: 2026, month: 12 }).success,
      ).toBe(true);
      expect(
        closeFiscalPeriodSchema.safeParse({ year: 1999, month: 13 }).success,
      ).toBe(false);
    });
  });

  describe("Journal UseCases", () => {
    const owner = { userId: "u-1", role: "OWNER", tenantId: "t-1" };
    const treasurer = { userId: "u-2", role: "TREASURER", tenantId: "t-1" };
    const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };

    it("executes CreateJournalUseCase for INCOME, EXPENSE, TRANSFER, and rejects invalid/unauthorized inputs", async () => {
      // Arrange
      const repo = makeMockJournalRepo();
      const uc = new CreateJournalUseCase(repo);

      // Act: Positive INCOME, EXPENSE, TRANSFER
      const inc = await uc.execute({
        context: treasurer,
        dto: {
          transactionDate: "2026-12-17",
          description: "Infak Jumat",
          transactionType: "INCOME",
          amount: 500_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_COUNTER,
        },
        idempotencyKey: "idem-1",
      });
      const exp = await uc.execute({
        context: treasurer,
        dto: {
          transactionDate: "2026-12-17",
          description: "Bayar Listrik",
          transactionType: "EXPENSE",
          amount: 300_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_COUNTER,
        },
      });
      const trf = await uc.execute({
        context: treasurer,
        dto: {
          transactionDate: "2026-12-17",
          description: "Setor Kas ke Bank",
          transactionType: "TRANSFER",
          amount: 1_000_000,
          fundId: UUID_FUND,
          targetFundId: UUID_FUND_2,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_COUNTER,
        },
      });

      // Negative: Auditor forbidden, unbalanced manual lines, incomplete simple payload
      const forbidden = await uc.execute({
        context: auditor,
        dto: {
          transactionDate: "2026-12-17",
          description: "Infak",
          transactionType: "INCOME",
          amount: 100_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_COUNTER,
        },
      });
      const unbalanced = await uc.execute({
        context: treasurer,
        dto: {
          transactionDate: "2026-12-17",
          description: "Manual Unbalanced",
          transactionType: "INCOME",
          lines: [
            {
              accountId: UUID_CASH,
              fundId: UUID_FUND,
              debit: 500_000,
              credit: 0,
            },
            {
              accountId: UUID_COUNTER,
              fundId: UUID_FUND,
              debit: 0,
              credit: 200_000,
            },
          ],
        },
      });
      const incomplete = await uc.execute({
        context: treasurer,
        dto: {
          transactionDate: "2026-12-17",
          description: "Missing Accounts",
          transactionType: "INCOME",
        },
      });

      // Assert
      expect(inc.isSuccess).toBe(true);
      expect(exp.isSuccess).toBe(true);
      expect(trf.isSuccess).toBe(true);
      expect(forbidden.isFailure).toBe(true);
      expect(forbidden.getError().statusCode).toBe(403);
      expect(unbalanced.isFailure).toBe(true);
      expect(unbalanced.getError().code).toBe("ERR_UNBALANCED_JOURNAL");
      expect(incomplete.isFailure).toBe(true);
    });

    it("executes Approve, Reverse, Paginate, GetById, and CloseFiscalPeriod UseCases (positive & negative)", async () => {
      // Arrange
      const pendingJournal = makeDomainJournal({ status: "PENDING_APPROVAL" });
      const postedJournal = makeDomainJournal({ status: "POSTED" });
      const repo = makeMockJournalRepo({
        getById: vi
          .fn()
          .mockResolvedValueOnce(Result.ok(pendingJournal))
          .mockResolvedValueOnce(Result.ok(postedJournal))
          .mockResolvedValueOnce(Result.ok(null))
          .mockResolvedValueOnce(Result.ok(postedJournal))
          .mockResolvedValueOnce(Result.ok(null))
          .mockResolvedValue(Result.ok(postedJournal)),
      });

      const approveUc = new ApproveJournalUseCase(repo);
      const reverseUc = new ReverseJournalUseCase(repo);
      const paginateUc = new PaginateJournalsUseCase(repo);
      const getByIdUc = new GetJournalByIdUseCase(repo);
      const closeUc = new CloseFiscalPeriodUseCase(repo);

      // Act
      const approveOk = await approveUc.execute({
        context: owner,
        id: UUID_JOURNAL,
      });
      const approveAlreadyPosted = await approveUc.execute({
        context: owner,
        id: UUID_JOURNAL,
      });
      const approveNotFound = await approveUc.execute({
        context: owner,
        id: UUID_JOURNAL,
      });
      const approveForbidden = await approveUc.execute({
        context: treasurer,
        id: UUID_JOURNAL,
      });

      const reverseOk = await reverseUc.execute({
        context: treasurer,
        id: UUID_JOURNAL,
        reason: "Salah nominal",
      });
      const reverseNotFound = await reverseUc.execute({
        context: treasurer,
        id: UUID_JOURNAL,
        reason: "Salah nominal",
      });

      const paginated = await paginateUc.execute({
        context: auditor,
        query: { page: 1, limit: 20 },
      });
      const found = await getByIdUc.execute({
        context: auditor,
        id: UUID_JOURNAL,
      });
      const closedOk = await closeUc.execute({
        context: owner,
        dto: { year: 2026, month: 12 },
      });
      const closedForbidden = await closeUc.execute({
        context: treasurer,
        dto: { year: 2026, month: 12 },
      });

      // Assert
      expect(approveOk.isSuccess).toBe(true);
      expect(approveAlreadyPosted.isFailure).toBe(true);
      expect(approveNotFound.isFailure).toBe(true);
      expect(approveForbidden.getError().statusCode).toBe(403);
      expect(reverseOk.isSuccess).toBe(true);
      expect(reverseNotFound.isFailure).toBe(true);
      expect(paginated.isSuccess).toBe(true);
      expect(found.isSuccess).toBe(true);
      expect(closedOk.isSuccess).toBe(true);
      expect(closedForbidden.getError().statusCode).toBe(403);
    });
  });

  describe("JournalRepository & JournalController", () => {
    it("calls Golang ledger endpoints with Idempotency-Key and handles errors (positive & negative)", async () => {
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
      const repo = new JournalRepository("http://127.0.0.1:2000");

      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              data: [makeBackendJournal()],
              meta: { pagination: { page: 1, limit: 10, total: 1 } },
            }),
            { status: 200 },
          ),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeBackendJournal() }), {
            status: 201,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ message: "Not Found" }), {
            status: 404,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeBackendJournal() }), {
            status: 200,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeBackendJournal() }), {
            status: 201,
          }),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              data: {
                year: 2026,
                month: 12,
                closedAt: "2026-12-31",
                status: "CLOSED",
              },
            }),
            { status: 200 },
          ),
        )
        .mockRejectedValueOnce(new Error("ECONNREFUSED"));

      // Act
      const pageRes = await repo.paginate({ page: 1, limit: 10 });
      const createRes = await repo.create(
        {
          transactionDate: "2026-12-17",
          description: "Infak",
          sourceType: "INCOME",
          lines: [
            {
              accountId: UUID_CASH,
              fundId: UUID_FUND,
              debit: 100_000,
              credit: 0,
            },
            {
              accountId: UUID_COUNTER,
              fundId: UUID_FUND,
              debit: 0,
              credit: 100_000,
            },
          ],
        },
        "idem-key-1",
      );
      const notFoundRes = await repo.getById(UUID_JOURNAL);
      const approveRes = await repo.approve(UUID_JOURNAL);
      const reverseRes = await repo.reverse(
        UUID_JOURNAL,
        "Koreksi",
        "idem-rev-1",
      );
      const closeRes = await repo.closeFiscalPeriod({ year: 2026, month: 12 });
      const netErrRes = await repo.paginate({ page: 1, limit: 10 });

      // Assert
      expect(pageRes.isSuccess).toBe(true);
      expect(createRes.isSuccess).toBe(true);
      expect(notFoundRes.isSuccess).toBe(true);
      expect(notFoundRes.getValue()).toBeNull();
      expect(approveRes.isSuccess).toBe(true);
      expect(reverseRes.isSuccess).toBe(true);
      expect(closeRes.isSuccess).toBe(true);
      expect(netErrRes.isFailure).toBe(true);
      expect(netErrRes.getError()).toBeInstanceOf(ApiError);
    });

    it("handles HTTP requests in JournalController (positive & negative)", async () => {
      // Arrange
      getAuthContextMock.mockResolvedValue({
        userId: "u-1",
        role: "OWNER",
        tenantId: "t-1",
        accessToken: "jwt-123",
      });
      const repo = makeMockJournalRepo({
        getById: vi
          .fn()
          .mockResolvedValue(
            Result.ok(makeDomainJournal({ status: "PENDING_APPROVAL" })),
          ),
      });
      const controller = new JournalController({
        paginateJournalsUseCase: new PaginateJournalsUseCase(repo),
        getJournalByIdUseCase: new GetJournalByIdUseCase(repo),
        createJournalUseCase: new CreateJournalUseCase(repo),
        approveJournalUseCase: new ApproveJournalUseCase(repo),
        reverseJournalUseCase: new ReverseJournalUseCase(repo),
        closeFiscalPeriodUseCase: new CloseFiscalPeriodUseCase(repo),
      });

      // Act
      const listRes = await controller.paginate(
        new Request("http://localhost/api/journals?page=1&limit=10"),
      );
      const badIdRes = await controller.getById(
        new Request("http://localhost/api/journals/bad"),
        { id: "not-a-uuid" },
      );
      const createRes = await controller.create(
        new Request("http://localhost/api/journals", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": "idem-ctrl-1",
          },
          body: JSON.stringify({
            transactionDate: "2026-12-17",
            description: "Infak Jumat",
            transactionType: "INCOME",
            amount: 500_000,
            fundId: UUID_FUND,
            cashAccountId: UUID_CASH,
            counterAccountId: UUID_COUNTER,
          }),
        }),
      );
      const approveRes = await controller.approve(
        new Request(`http://localhost/api/journals/${UUID_JOURNAL}/approve`, {
          method: "POST",
        }),
        { id: UUID_JOURNAL },
      );
      const closeRes = await controller.closeFiscalPeriod(
        new Request("http://localhost/api/periods/close", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ year: 2026, month: 12 }),
        }),
      );

      // Assert
      expect(listRes.status).toBe(200);
      expect(badIdRes.status).toBe(400);
      expect(createRes.status).toBe(201);
      expect(approveRes.status).toBe(200);
      expect(closeRes.status).toBe(200);
    });
  });
});
