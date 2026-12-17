import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DELETE as accountByIdDelete,
  GET as accountByIdGet,
} from "@/app/api/accounts/[id]/route";
import {
  GET as accountsGet,
  POST as accountsPost,
} from "@/app/api/accounts/route";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { runWithContext } from "@/libs/requestContext";
import * as AuthContextModule from "@/security/AuthContext";
import { CreateAccountUseCase } from "./application/usecases/CreateAccountUseCase";
import { DeactivateAccountUseCase } from "./application/usecases/DeactivateAccountUseCase";
import { GetAccountByIdUseCase } from "./application/usecases/GetAccountByIdUseCase";
import { PaginateAccountsUseCase } from "./application/usecases/PaginateAccountsUseCase";
import { AccountEntity } from "./domain/entities/AccountEntity";
import type { IAccountRepository } from "./domain/interfaces/IAccountRepository";
import { AccountMapper } from "./domain/mappers/AccountMapper";
import { AccountController } from "./infrastructure/http/AccountController";
import { AccountRepository } from "./infrastructure/repo/AccountRepository";
import { createAccountSchema } from "./infrastructure/validators/account.validator";
import { useAccountsApi } from "./presentation/hooks/useAccountsApi";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

function makeAccount(isSystem = false) {
  return AccountEntity.create({
    id: VALID_UUID,
    fundId: VALID_UUID,
    parentId: null,
    code: "1101",
    name: "Kas Tunai Masjid",
    accountType: "ASSET",
    normalBalance: "DEBIT",
    isSystem,
    isActive: true,
  });
}

function createMockAccountRepo(): IAccountRepository {
  return {
    paginate: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    deactivate: vi.fn(),
  };
}

describe("Accounts Module Suite (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates createAccountSchema and maps AccountMapper", () => {
    // Arrange & Act & Assert
    expect(
      createAccountSchema.safeParse({
        fundId: VALID_UUID,
        code: "1101",
        name: "Kas Tunai",
        accountType: "ASSET",
        normalBalance: "DEBIT",
      }).success,
    ).toBe(true);

    expect(
      createAccountSchema.safeParse({
        fundId: "bad-uuid",
        code: "1",
        name: "K",
        accountType: "UNKNOWN",
        normalBalance: "DEBIT",
      }).success,
    ).toBe(false);

    const mapped = AccountMapper.toDomain({
      id: VALID_UUID,
      fund_id: VALID_UUID,
      code: "4101",
      name: "Infaq Jumat",
      account_type: "REVENUE",
      is_system: true,
      is_active: true,
    });
    expect(mapped.normalBalance).toBe("CREDIT");
    expect(AccountMapper.toResponseDTO(mapped).isSystem).toBe(true);
  });

  it("executes Paginate, GetById, Create, and Deactivate UseCases (forbidding system account deactivation)", async () => {
    // Arrange
    const repo = createMockAccountRepo();
    const ownerCtx = { userId: "u1", tenantId: "t1", role: "OWNER" };
    const auditorCtx = { userId: "u2", tenantId: "t1", role: "AUDITOR" };

    // Paginate & GetById
    vi.mocked(repo.paginate).mockResolvedValueOnce(
      Result.ok({
        items: [makeAccount()],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    );
    expect(
      (
        await new PaginateAccountsUseCase(repo).execute({
          context: auditorCtx,
          query: { page: 1, limit: 20 },
        })
      ).getValue().items,
    ).toHaveLength(1);

    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(null));
    expect(
      (
        await new GetAccountByIdUseCase(repo).execute({
          context: auditorCtx,
          id: VALID_UUID,
        })
      ).getError().statusCode,
    ).toBe(404);

    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(makeAccount()));
    expect(
      (
        await new GetAccountByIdUseCase(repo).execute({
          context: auditorCtx,
          id: VALID_UUID,
        })
      ).getValue().code,
    ).toBe("1101");

    // Create: AUDITOR forbidden 403, OWNER allowed 201
    const createUC = new CreateAccountUseCase(repo);
    expect(
      (
        await createUC.execute({
          context: auditorCtx,
          dto: {
            fundId: VALID_UUID,
            code: "1102",
            name: "Bank BSI",
            accountType: "ASSET",
            normalBalance: "DEBIT",
          },
        })
      ).getError().statusCode,
    ).toBe(403);

    vi.mocked(repo.create).mockResolvedValueOnce(Result.ok(makeAccount()));
    expect(
      (
        await createUC.execute({
          context: ownerCtx,
          dto: {
            fundId: VALID_UUID,
            code: " 1102 ",
            name: " Bank BSI ",
            accountType: "ASSET",
            normalBalance: "DEBIT",
          },
        })
      ).isSuccess,
    ).toBe(true);

    // Deactivate: forbids system account
    const deactivateUC = new DeactivateAccountUseCase(repo);
    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(makeAccount(true)));
    expect(
      (
        await deactivateUC.execute({ context: ownerCtx, id: VALID_UUID })
      ).getError().code,
    ).toBe("ERR_SYSTEM_ACCOUNT_IMMUTABLE");

    vi.mocked(repo.getById).mockResolvedValueOnce(
      Result.ok(makeAccount(false)),
    );
    vi.mocked(repo.deactivate).mockResolvedValueOnce(Result.ok(undefined));
    expect(
      (
        await deactivateUC.execute({ context: ownerCtx, id: VALID_UUID })
      ).getValue().deactivated,
    ).toBe(true);
  });

  it("calls Golang API Gateway in AccountRepository, AccountController, useAccountsApi, and routes", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u1",
      tenantId: VALID_UUID,
      tenantSlug: "al-ikhlas",
      role: "OWNER",
      accessToken: "jwt-1",
    });
    const repo = new AccountRepository("http://127.0.0.1:2000/");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const payload = {
      id: VALID_UUID,
      fund_id: VALID_UUID,
      code: "1101",
      name: "Kas Tunai",
      account_type: "ASSET",
    };

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: [payload] }), { status: 200 }),
    );
    expect(
      (
        await runWithContext({ requestId: "r1" }, () =>
          repo.paginate({ page: 1, limit: 10 }),
        )
      ).getValue().items,
    ).toHaveLength(1);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 404 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()).toBeNull();

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: payload }), { status: 201 }),
    );
    expect(
      (
        await repo.create({
          fundId: VALID_UUID,
          code: "1101",
          name: "Kas",
          accountType: "ASSET",
          normalBalance: "DEBIT",
        })
      ).isSuccess,
    ).toBe(true);

    fetchSpy.mockResolvedValueOnce(new Response("", { status: 200 }));
    expect((await repo.deactivate(VALID_UUID)).isSuccess).toBe(true);

    fetchSpy.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect((await repo.deactivate(VALID_UUID)).getError().statusCode).toBe(502);

    // Controller + Hook + Routes
    const mockRepo = createMockAccountRepo();
    vi.mocked(mockRepo.paginate).mockResolvedValue(
      Result.ok({
        items: [makeAccount()],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    );
    vi.mocked(mockRepo.getById).mockResolvedValue(
      Result.ok(makeAccount(false)),
    );
    vi.mocked(mockRepo.create).mockResolvedValue(Result.ok(makeAccount()));
    vi.mocked(mockRepo.deactivate).mockResolvedValue(Result.ok(undefined));

    const controller = new AccountController({
      paginateAccountsUseCase: new PaginateAccountsUseCase(mockRepo),
      getAccountByIdUseCase: new GetAccountByIdUseCase(mockRepo),
      createAccountUseCase: new CreateAccountUseCase(mockRepo),
      deactivateAccountUseCase: new DeactivateAccountUseCase(mockRepo),
    });

    expect(
      (
        await controller.paginate(
          new Request("http://localhost/api/accounts?isActive=true"),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.create(
          new Request("http://localhost/api/accounts", {
            method: "POST",
            body: JSON.stringify({
              fundId: VALID_UUID,
              code: "1102",
              name: "BSI",
              accountType: "ASSET",
              normalBalance: "DEBIT",
            }),
          }),
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await controller.create(
          new Request("http://localhost/api/accounts", {
            method: "POST",
            body: JSON.stringify({ code: "1" }),
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await controller.getById(new Request("http://localhost"), {
          id: VALID_UUID,
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.deactivate(new Request("http://localhost"), {
          id: VALID_UUID,
        })
      ).status,
    ).toBe(200);

    // Hook
    fetchSpy.mockImplementation(
      async () =>
        new Response(
          JSON.stringify({ success: true, message: "OK", data: [] }),
          { status: 200 },
        ),
    );
    const { result } = renderHook(() => useAccountsApi());
    await act(async () => {
      await result.current.paginate();
      await result.current.create({
        fundId: VALID_UUID,
        code: "1102",
        name: "BSI",
        accountType: "ASSET",
        normalBalance: "DEBIT",
      });
      await result.current.deactivate(VALID_UUID);
    });

    // Routes
    expect(
      (
        await accountsGet(new Request("http://localhost/api/accounts"))
      ).headers.get("x-request-id"),
    ).toBeTruthy();
    expect(
      (
        await accountsPost(
          new Request("http://localhost/api/accounts", {
            method: "POST",
            body: "{}",
          }),
        )
      ).headers.get("x-request-id"),
    ).toBeTruthy();
    expect(
      (
        await accountByIdGet(new Request("http://localhost"), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await accountByIdDelete(new Request("http://localhost"), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
  });
});
