// @vitest-environment node
import {
  GetObjectCommand,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as journalIdRoute from "@/app/api/journals/[id]/route";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { CloudflareR2StorageService } from "@/core/utils/CloudflareR2StorageService";
import { StreamPrivateFileUseCase } from "@/modules/files/application/usecases/StreamPrivateFileUseCase";
import { UploadReceiptUseCase } from "@/modules/files/application/usecases/UploadReceiptUseCase";
import { FileDocumentEntity } from "@/modules/files/domain/entities/FileDocumentEntity";
import type { IFileRepository } from "@/modules/files/domain/interfaces/IFileRepository";
import { FileAuthorizationPolicy } from "@/modules/files/domain/policies/FileAuthorizationPolicy";
import { FileController } from "@/modules/files/infrastructure/http/FileController";
import { ApproveJournalUseCase } from "@/modules/journals/application/usecases/ApproveJournalUseCase";
import { CloseFiscalPeriodUseCase } from "@/modules/journals/application/usecases/CloseFiscalPeriodUseCase";
import { CreateJournalUseCase } from "@/modules/journals/application/usecases/CreateJournalUseCase";
import { GetJournalByIdUseCase } from "@/modules/journals/application/usecases/GetJournalByIdUseCase";
import { PaginateJournalsUseCase } from "@/modules/journals/application/usecases/PaginateJournalsUseCase";
import { ReverseJournalUseCase } from "@/modules/journals/application/usecases/ReverseJournalUseCase";
import type { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalController } from "@/modules/journals/infrastructure/http/JournalController";

const { getAuthContextMock, requireAuthContextMock } = vi.hoisted(() => ({
  getAuthContextMock: vi.fn(),
  requireAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  getAuthContext: getAuthContextMock,
  requireAuthContext: requireAuthContextMock,
}));

const UUID_FUND = "22222222-2222-4222-8222-222222222222";
const UUID_CASH = "44444444-4444-4444-8444-444444444444";
const UUID_REV = "55555555-5555-4555-8555-555555555555";
const UUID_EXP = "66666666-6666-4666-8666-666666666666";

function createInMemoryJournalRepo(approvalThreshold = 5_000_000): {
  repo: IJournalRepository;
  store: Map<string, JournalEntryEntity>;
} {
  const store = new Map<string, JournalEntryEntity>();
  let seq = 1;

  const repo: IJournalRepository = {
    paginate: async () =>
      Result.ok({
        items: Array.from(store.values()),
        pagination: createPaginationMeta(1, 20, store.size),
      }),
    getById: async (id) => Result.ok(store.get(id) ?? null),
    create: async (payload) => {
      const id = crypto.randomUUID();
      const total = payload.lines.reduce((acc, l) => acc + l.debit, 0);
      const status =
        payload.sourceType === "EXPENSE" && total > approvalThreshold
          ? "PENDING_APPROVAL"
          : "POSTED";

      const entity = JournalMapper.toDomain({
        id,
        entry_number: `JRN-2026-${String(seq++).padStart(4, "0")}`,
        transaction_date: payload.transactionDate,
        description: payload.description,
        source_type: payload.sourceType,
        status,
        receipt_document_id: payload.receiptDocumentId ?? null,
        reversed_entry_id: null,
        lines: payload.lines.map((l) => ({
          account_id: l.accountId,
          fund_id: l.fundId,
          debit: l.debit,
          credit: l.credit,
          memo: l.memo ?? null,
        })),
      }).getValue();

      store.set(id, entity);
      return Result.ok(entity);
    },
    approve: async (id) => {
      const existing = store.get(id);
      if (!existing) {
        return Result.fail(
          new AppError("Not found", { statusCode: 404, code: "ERR_NOT_FOUND" }),
        );
      }
      const approved = JournalMapper.toDomain({
        id: existing.id,
        entry_number: existing.entryNumber,
        transaction_date: existing.transactionDate.toISOString().slice(0, 10),
        description: existing.description,
        source_type: existing.sourceType,
        status: "POSTED",
        receipt_document_id: existing.receiptDocumentId,
        reversed_entry_id: existing.reversedEntryId,
        lines: existing.lines.map((l) => ({
          account_id: l.accountId,
          fund_id: l.fundId,
          debit: l.debit.amount,
          credit: l.credit.amount,
          memo: l.memo,
        })),
      }).getValue();
      store.set(id, approved);
      return Result.ok(approved);
    },
    reverse: async (id, reason) => {
      const original = store.get(id);
      if (!original) {
        return Result.fail(
          new AppError("Not found", { statusCode: 404, code: "ERR_NOT_FOUND" }),
        );
      }
      const reversalId = crypto.randomUUID();
      const reversal = JournalMapper.toDomain({
        id: reversalId,
        entry_number: `REV-2026-${String(seq++).padStart(4, "0")}`,
        transaction_date: original.transactionDate.toISOString().slice(0, 10),
        description: `Reversal: ${reason}`,
        source_type: "REVERSAL",
        status: "POSTED",
        receipt_document_id: null,
        reversed_entry_id: original.id,
        lines: original.lines.map((l) => ({
          account_id: l.accountId,
          fund_id: l.fundId,
          debit: l.credit.amount,
          credit: l.debit.amount,
          memo: `Reversal: ${reason}`,
        })),
      }).getValue();

      // Mark original as already reversed
      const updatedOriginal = JournalMapper.toDomain({
        id: original.id,
        entry_number: original.entryNumber,
        transaction_date: original.transactionDate.toISOString().slice(0, 10),
        description: original.description,
        source_type: original.sourceType,
        status: "POSTED",
        receipt_document_id: original.receiptDocumentId,
        reversed_entry_id: reversalId,
        lines: original.lines.map((l) => ({
          account_id: l.accountId,
          fund_id: l.fundId,
          debit: l.debit.amount,
          credit: l.credit.amount,
          memo: l.memo,
        })),
      }).getValue();

      store.set(original.id, updatedOriginal);
      store.set(reversalId, reversal);
      return Result.ok(reversal);
    },
    closeFiscalPeriod: async (dto) =>
      Result.ok({
        year: dto.year,
        month: dto.month,
        closedAt: new Date().toISOString(),
        status: "CLOSED",
      }),
  };

  return { repo, store };
}

describe("Blackbox Fase 2 — Core Keuangan ISAK 35, Reversal, & Private Files", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1. Input Pemasukan -> POSTED; Pengeluaran > threshold -> PENDING_APPROVAL; TREASURER approve -> 403; OWNER approve -> POSTED", async () => {
    // Arrange
    const { repo } = createInMemoryJournalRepo(5_000_000);
    const controller = new JournalController({
      paginateJournalsUseCase: new PaginateJournalsUseCase(repo),
      getJournalByIdUseCase: new GetJournalByIdUseCase(repo),
      createJournalUseCase: new CreateJournalUseCase(repo),
      approveJournalUseCase: new ApproveJournalUseCase(repo),
      reverseJournalUseCase: new ReverseJournalUseCase(repo),
      closeFiscalPeriodUseCase: new CloseFiscalPeriodUseCase(repo),
    });

    const treasurerSession = {
      userId: "treasurer-1",
      role: "TREASURER",
      tenantId: "tenant-1",
      accessToken: "jwt-tr",
    };
    const ownerSession = {
      userId: "owner-1",
      role: "OWNER",
      tenantId: "tenant-1",
      accessToken: "jwt-ow",
    };

    // Act 1: Pemasukan oleh Bendahara -> langsung POSTED
    getAuthContextMock.mockResolvedValue(treasurerSession);
    const incomeRes = await controller.create(
      new Request("http://localhost/api/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionDate: "2026-12-17",
          description: "Infak Kotak Amal Jumat",
          transactionType: "INCOME",
          amount: 2_000_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_REV,
        }),
      }),
    );
    const incomeBody = (await incomeRes.json()) as {
      data: { id: string; status: string };
    };

    // Act 2: Pengeluaran di atas threshold (Rp 7.500.000 > Rp 5.000.000) -> PENDING_APPROVAL
    const expenseRes = await controller.create(
      new Request("http://localhost/api/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionDate: "2026-12-17",
          description: "Renovasi Atap Masjid",
          transactionType: "EXPENSE",
          amount: 7_500_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_EXP,
        }),
      }),
    );
    const expenseBody = (await expenseRes.json()) as {
      data: { id: string; status: string };
    };

    // Act 3: TREASURER mencoba approve -> ditolak 403
    const treasurerApproveRes = await controller.approve(
      new Request(
        `http://localhost/api/journals/${expenseBody.data.id}/approve`,
        { method: "POST" },
      ),
      { id: expenseBody.data.id },
    );

    // Act 4: OWNER approve -> berhasil menjadi POSTED
    getAuthContextMock.mockResolvedValue(ownerSession);
    const ownerApproveRes = await controller.approve(
      new Request(
        `http://localhost/api/journals/${expenseBody.data.id}/approve`,
        { method: "POST" },
      ),
      { id: expenseBody.data.id },
    );
    const ownerApproveBody = (await ownerApproveRes.json()) as {
      data: { status: string };
    };

    // Assert
    expect(incomeRes.status).toBe(201);
    expect(incomeBody.data.status).toBe("POSTED");
    expect(expenseRes.status).toBe(201);
    expect(expenseBody.data.status).toBe("PENDING_APPROVAL");
    expect(treasurerApproveRes.status).toBe(403);
    expect(ownerApproveRes.status).toBe(200);
    expect(ownerApproveBody.data.status).toBe("POSTED");
  });

  it("2. Immutability & Reversal: tanpa DELETE route, POST reverse sukses, reverse ulang ditolak 422", async () => {
    // Arrange
    const { repo } = createInMemoryJournalRepo();
    const controller = new JournalController({
      paginateJournalsUseCase: new PaginateJournalsUseCase(repo),
      getJournalByIdUseCase: new GetJournalByIdUseCase(repo),
      createJournalUseCase: new CreateJournalUseCase(repo),
      approveJournalUseCase: new ApproveJournalUseCase(repo),
      reverseJournalUseCase: new ReverseJournalUseCase(repo),
      closeFiscalPeriodUseCase: new CloseFiscalPeriodUseCase(repo),
    });

    getAuthContextMock.mockResolvedValue({
      userId: "treasurer-1",
      role: "TREASURER",
      tenantId: "tenant-1",
      accessToken: "jwt-tr",
    });

    const createdRes = await controller.create(
      new Request("http://localhost/api/journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionDate: "2026-12-17",
          description: "Salah catat infak",
          transactionType: "INCOME",
          amount: 1_000_000,
          fundId: UUID_FUND,
          cashAccountId: UUID_CASH,
          counterAccountId: UUID_REV,
        }),
      }),
    );
    const createdBody = (await createdRes.json()) as { data: { id: string } };

    // Act 1: Reverse pertama -> 201
    const firstReverseRes = await controller.reverse(
      new Request(
        `http://localhost/api/journals/${createdBody.data.id}/reverse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "Salah input nominal" }),
        },
      ),
      { id: createdBody.data.id },
    );

    // Act 2: Reverse ulang jurnal yang sudah di-reverse -> 422
    const secondReverseRes = await controller.reverse(
      new Request(
        `http://localhost/api/journals/${createdBody.data.id}/reverse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "Coba reverse kedua kali" }),
        },
      ),
      { id: createdBody.data.id },
    );

    // Assert
    expect("DELETE" in journalIdRoute).toBe(false);
    expect(firstReverseRes.status).toBe(201);
    expect(secondReverseRes.status).toBe(422);
  });

  it("3. Proteksi File Bukti Privat (/api/files/[documentId]): pemilik 200 no-store, tanpa sesi 401, tenant lain 403", async () => {
    // Arrange
    const r2Objects = new Map<string, Uint8Array>();
    const mockClient = {
      send: vi.fn(async (cmd: unknown) => {
        if (cmd instanceof PutObjectCommand) {
          r2Objects.set(
            cmd.input.Key ?? "",
            new Uint8Array(cmd.input.Body as Uint8Array),
          );
          return {};
        }
        if (cmd instanceof GetObjectCommand) {
          const found = r2Objects.get(cmd.input.Key ?? "");
          if (!found) {
            throw Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey" });
          }
          return { Body: { transformToByteArray: async () => found } };
        }
        return {};
      }),
    } as unknown as S3Client;

    const r2 = new CloudflareR2StorageService({
      accountId: "cf-acc-1",
      accessKeyId: "k",
      secretAccessKey: "s",
      bucket: "takmiramanah-private",
      client: mockClient,
    });

    const docs = new Map<string, FileDocumentEntity>();
    const fileRepo: IFileRepository = {
      create: async (input) => {
        const entity = FileDocumentEntity.create(input);
        docs.set(entity.id, entity);
        return entity;
      },
      findById: async (id) => docs.get(id) ?? null,
    };

    const policy = new FileAuthorizationPolicy();
    const controller = new FileController(
      new UploadReceiptUseCase(r2, fileRepo),
      new StreamPrivateFileUseCase(r2, fileRepo, policy),
      policy,
    );

    // Upload oleh tenant A
    requireAuthContextMock.mockResolvedValueOnce(
      Result.ok({
        userId: "owner-a",
        role: "OWNER",
        tenantId: "tenant-a",
        accessToken: "tok-a",
      }),
    );
    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "kwitansi.jpg", {
        type: "image/jpeg",
      }),
    );
    const uploadJson = (await (
      await controller.upload(
        new NextRequest("http://localhost/api/files/upload", {
          method: "POST",
          body: form,
        }),
      )
    ).json()) as { data: { documentId: string } };
    const docId = uploadJson.data.documentId;

    // Act 1: Pemilik tenant A stream -> 200 + private, no-store
    requireAuthContextMock.mockResolvedValueOnce(
      Result.ok({
        userId: "auditor-a",
        role: "AUDITOR",
        tenantId: "tenant-a",
        accessToken: "tok-a2",
      }),
    );
    const ownerStreamRes = await controller.stream(
      new NextRequest(`http://localhost/api/files/${docId}`),
      docId,
    );

    // Act 2: Tanpa sesi -> 401
    requireAuthContextMock.mockResolvedValueOnce(
      Result.fail(
        new AppError("Unauthorized", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      ),
    );
    const unauthStreamRes = await controller.stream(
      new NextRequest(`http://localhost/api/files/${docId}`),
      docId,
    );

    // Act 3: Tenant B mencoba akses file Tenant A -> 403
    requireAuthContextMock.mockResolvedValueOnce(
      Result.ok({
        userId: "owner-b",
        role: "OWNER",
        tenantId: "tenant-b",
        accessToken: "tok-b",
      }),
    );
    const crossTenantStreamRes = await controller.stream(
      new NextRequest(`http://localhost/api/files/${docId}`),
      docId,
    );

    // Assert
    expect(ownerStreamRes.status).toBe(200);
    expect(ownerStreamRes.headers.get("Cache-Control")).toBe(
      "private, no-store",
    );
    expect(ownerStreamRes.headers.get("Content-Disposition")).toContain(
      "inline",
    );
    expect(unauthStreamRes.status).toBe(401);
    expect(crossTenantStreamRes.status).toBe(403);
  });
});
