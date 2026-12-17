import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as fundByIdGet } from "@/app/api/funds/[id]/route";
import { GET as fundsGet } from "@/app/api/funds/route";
import { GET as fundSummaryGet } from "@/app/api/funds/summary/route";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { runWithContext } from "@/libs/requestContext";
import { Money } from "@/modules/journals/domain/value-objects/Money";
import * as AuthContextModule from "@/security/AuthContext";
import { GetFundByIdUseCase } from "./application/usecases/GetFundByIdUseCase";
import { GetFundSummaryUseCase } from "./application/usecases/GetFundSummaryUseCase";
import { PaginateFundsUseCase } from "./application/usecases/PaginateFundsUseCase";
import { FundEntity } from "./domain/entities/FundEntity";
import type { IFundRepository } from "./domain/interfaces/IFundRepository";
import { FundMapper } from "./domain/mappers/FundMapper";
import { FundController } from "./infrastructure/http/FundController";
import { FundRepository } from "./infrastructure/repo/FundRepository";
import { useFundsApi } from "./presentation/hooks/useFundsApi";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

function makeFund(id = VALID_UUID) {
  return FundEntity.create({
    id,
    code: "FUND-OPR",
    name: "Dana Operasional",
    restrictionType: "UNRESTRICTED",
    balance: Money.create(12500000).getValue(),
    isActive: true,
  });
}

function createMockFundRepo(): IFundRepository {
  return {
    paginate: vi.fn(),
    getById: vi.fn(),
    getSummary: vi.fn(),
  };
}

describe("Funds Module Suite (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("maps FundMapper positive and negative balances", () => {
    // Arrange & Act
    const valid = FundMapper.toDomain({
      id: VALID_UUID,
      code: "ZAKAT",
      name: "Dana Zakat",
      restriction_type: "TEMPORARILY_RESTRICTED",
      balance: 5000000,
      is_active: true,
    });
    const invalidFloat = FundMapper.toDomain({
      id: VALID_UUID,
      code: "BAD",
      name: "Bad",
      balance: 100.5,
    });
    const summary = FundMapper.toSummaryDTO({
      unrestricted_balance: 1000000,
      restricted_balance: 2000000,
      funds_count: 2,
    });

    // Assert
    expect(valid.isSuccess).toBe(true);
    expect(valid.getValue().restrictionType).toBe("RESTRICTED");
    expect(FundMapper.toResponseDTO(valid.getValue()).formattedBalance).toBe(
      "Rp 5.000.000",
    );
    expect(invalidFloat.isFailure).toBe(true);
    expect(summary.totalBalance).toBe(3000000);
  });

  it("executes PaginateFunds, GetFundSummary, and GetFundById UseCases", async () => {
    // Arrange
    const repo = createMockFundRepo();
    const fund = makeFund();
    const ctx = { userId: "u1", tenantId: "t1", role: "TREASURER" };

    // Act & Assert: Unauthenticated 401
    expect(
      (
        await new PaginateFundsUseCase(repo).execute({
          context: null,
          query: { page: 1, limit: 10 },
        })
      ).getError().statusCode,
    ).toBe(401);
    expect(
      (
        await new GetFundSummaryUseCase(repo).execute({ context: null })
      ).getError().statusCode,
    ).toBe(401);
    expect(
      (
        await new GetFundByIdUseCase(repo).execute({
          context: null,
          id: VALID_UUID,
        })
      ).getError().statusCode,
    ).toBe(401);

    // Act & Assert: Positive & 404/500
    vi.mocked(repo.paginate).mockResolvedValueOnce(
      Result.ok({ items: [fund], pagination: createPaginationMeta(1, 10, 1) }),
    );
    expect(
      (
        await new PaginateFundsUseCase(repo).execute({
          context: ctx,
          query: { page: 1, limit: 10 },
        })
      ).getValue().items,
    ).toHaveLength(1);

    vi.mocked(repo.getSummary).mockResolvedValueOnce(
      Result.ok({
        unrestrictedBalance: 100,
        restrictedBalance: 200,
        totalBalance: 300,
        fundsCount: 2,
      }),
    );
    expect(
      (
        await new GetFundSummaryUseCase(repo).execute({ context: ctx })
      ).getValue().totalBalance,
    ).toBe(300);

    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(null));
    expect(
      (
        await new GetFundByIdUseCase(repo).execute({
          context: ctx,
          id: VALID_UUID,
        })
      ).getError().statusCode,
    ).toBe(404);

    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(fund));
    expect(
      (
        await new GetFundByIdUseCase(repo).execute({
          context: ctx,
          id: VALID_UUID,
        })
      ).getValue().code,
    ).toBe("FUND-OPR");
  });

  it("calls Golang API Gateway in FundRepository, FundController, useFundsApi, and routes", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u1",
      tenantId: VALID_UUID,
      tenantSlug: "al-ikhlas",
      role: "TREASURER",
      accessToken: "jwt-1",
    });
    const repo = new FundRepository("http://127.0.0.1:2000/");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [{ id: VALID_UUID, code: "OPR", name: "Opr", balance: 1000 }],
        }),
        { status: 200 },
      ),
    );
    expect(
      (
        await runWithContext({ requestId: "r1" }, () =>
          repo.paginate({ page: 1, limit: 10 }),
        )
      ).getValue().items,
    ).toHaveLength(1);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Err" }), { status: 500 }),
    );
    expect((await repo.paginate({ page: 1, limit: 10 })).isFailure).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 404 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()).toBeNull();

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { id: VALID_UUID, code: "OPR", name: "Opr", balance: 1000 },
        }),
        { status: 200 },
      ),
    );
    expect((await repo.getById(VALID_UUID)).getValue()?.code).toBe("OPR");

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { total_balance: 5000 } }), {
        status: 200,
      }),
    );
    expect((await repo.getSummary()).getValue().totalBalance).toBe(5000);

    fetchSpy.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect((await repo.getSummary()).getError().statusCode).toBe(502);

    // Controller + Hook + Routes
    const mockRepo = createMockFundRepo();
    vi.mocked(mockRepo.paginate).mockResolvedValue(
      Result.ok({
        items: [makeFund()],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    );
    vi.mocked(mockRepo.getSummary).mockResolvedValue(
      Result.ok({
        unrestrictedBalance: 100,
        restrictedBalance: 0,
        totalBalance: 100,
        fundsCount: 1,
      }),
    );
    vi.mocked(mockRepo.getById).mockResolvedValue(Result.ok(makeFund()));

    const controller = new FundController({
      paginateFundsUseCase: new PaginateFundsUseCase(mockRepo),
      getFundSummaryUseCase: new GetFundSummaryUseCase(mockRepo),
      getFundByIdUseCase: new GetFundByIdUseCase(mockRepo),
    });

    expect(
      (
        await controller.paginate(
          new Request("http://localhost/api/funds?isActive=true"),
        )
      ).status,
    ).toBe(200);
    expect((await controller.getSummary()).status).toBe(200);
    expect(
      (
        await controller.getById(new Request("http://localhost"), {
          id: VALID_UUID,
        })
      ).status,
    ).toBe(200);
    expect(
      (await controller.getById(new Request("http://localhost"), { id: "bad" }))
        .status,
    ).toBe(400);

    // Hook
    fetchSpy.mockImplementation(
      async () =>
        new Response(
          JSON.stringify({ success: true, message: "OK", data: [] }),
          { status: 200 },
        ),
    );
    const { result } = renderHook(() => useFundsApi());
    await act(async () => {
      await result.current.paginate();
      await result.current.getSummary();
      await result.current.getById(VALID_UUID);
    });

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: "Fail",
          error: { code: "E" },
        }),
        { status: 500 },
      ),
    );
    await act(async () => {
      await expect(result.current.getSummary()).rejects.toThrow(/Fail/);
    });

    // Routes
    expect(
      (await fundsGet(new Request("http://localhost/api/funds"))).headers.get(
        "x-request-id",
      ),
    ).toBeTruthy();
    expect(
      (
        await fundSummaryGet(new Request("http://localhost/api/funds/summary"))
      ).headers.get("x-request-id"),
    ).toBeTruthy();
    expect(
      (
        await fundByIdGet(new Request("http://localhost"), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
  });
});
