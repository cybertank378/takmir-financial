import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GET as mosqueByIdGet,
  PATCH as mosqueByIdPatch,
} from "@/app/api/mosques/[id]/route";
import {
  GET as mosquesGet,
  PATCH as mosquesPatch,
} from "@/app/api/mosques/route";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { runWithContext } from "@/libs/requestContext";
import * as AuthContextModule from "@/security/AuthContext";
import { GetMosqueProfileUseCase } from "./application/usecases/GetMosqueProfileUseCase";
import { PaginateMosquesUseCase } from "./application/usecases/PaginateMosquesUseCase";
import { UpdateMosqueProfileUseCase } from "./application/usecases/UpdateMosqueProfileUseCase";
import { MosqueEntity } from "./domain/entities/MosqueEntity";
import type { IMosqueRepository } from "./domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "./domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "./domain/policies/MosqueAuthorizationPolicy";
import { MosqueSlug } from "./domain/value-objects/MosqueSlug";
import { MosqueController } from "./infrastructure/http/MosqueController";
import { MosqueRepository } from "./infrastructure/repo/MosqueRepository";
import { updateMosqueProfileSchema } from "./infrastructure/validators/mosque.validator";
import { useMosqueApi } from "./presentation/hooks/useMosqueApi";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

function makeMosqueEntity(id = VALID_UUID) {
  return MosqueEntity.create({
    id,
    name: "Masjid Agung Al-Ikhlas",
    slug: MosqueSlug.create("masjid-al-ikhlas").getValue(),
    customDomain: "keuangan.alikhlas.id",
    address: "Jl. Raya No. 1",
    timezone: "Asia/Jakarta",
    approvalThreshold: 5000000,
    publicTransparencyEnabled: true,
    status: "ACTIVE",
    version: 2,
  });
}

function createMockMosqueRepo(): IMosqueRepository {
  return {
    getMyMosqueProfile: vi.fn(),
    updateMyMosqueProfile: vi.fn(),
    getById: vi.fn(),
    updateById: vi.fn(),
    paginate: vi.fn(),
  };
}

describe("Mosques Module Full Suite (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates mosque.validator.ts positive and negative approvalThreshold inputs", () => {
    // Arrange & Act & Assert
    expect(
      updateMosqueProfileSchema.safeParse({
        name: "Masjid Baru",
        approvalThreshold: 0,
        publicTransparencyEnabled: true,
      }).success,
    ).toBe(true);

    expect(
      updateMosqueProfileSchema.safeParse({ approvalThreshold: -1000 }).success,
    ).toBe(false);
    expect(
      updateMosqueProfileSchema.safeParse({ approvalThreshold: 1500.5 })
        .success,
    ).toBe(false);
    expect(updateMosqueProfileSchema.safeParse({ name: "AB" }).success).toBe(
      false,
    );
  });

  it("maps MosqueMapper and checks MosqueAuthorizationPolicy edge cases", () => {
    // Arrange & Act
    const mapped = MosqueMapper.toDomain({
      id: VALID_UUID,
      name: "Masjid A",
      slug: "masjid-a",
      approval_threshold: -100,
      public_transparency_enabled: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
    });
    const invalidSlug = MosqueMapper.toDomain({
      id: VALID_UUID,
      name: "Bad",
      slug: "takmirdigital",
    });

    // Assert: Mapper
    expect(mapped.isSuccess).toBe(true);
    expect(mapped.getValue().approvalThreshold).toBe(0);
    expect(mapped.getValue().customDomain).toBeNull();
    expect(mapped.getValue().address).toBeNull();
    expect(mapped.getValue().publicTransparencyEnabled).toBe(false);
    expect(invalidSlug.isFailure).toBe(true);

    // Assert: Policy negative cases
    expect(
      MosqueAuthorizationPolicy.canReadProfile(null).getError().statusCode,
    ).toBe(401);
    expect(
      MosqueAuthorizationPolicy.canUpdateProfile(null, {}).getError()
        .statusCode,
    ).toBe(401);
    expect(
      MosqueAuthorizationPolicy.canUpdateProfile(
        { userId: "u1", tenantId: "t1", role: "OWNER" },
        { name: "X" },
        "t2",
      ).getError().code,
    ).toBe("ERR_TENANT_SCOPE_VIOLATION");
    expect(
      MosqueAuthorizationPolicy.canUpdateProfile(
        { userId: "u4", tenantId: "t1", role: "STAFF" },
        { name: "X" },
      ).getError().statusCode,
    ).toBe(403);
    expect(
      MosqueAuthorizationPolicy.canPaginateAll(null).getError().statusCode,
    ).toBe(401);
  });

  it("executes Get, Update, and Paginate Mosques UseCases for positive and negative scenarios", async () => {
    // Arrange
    const repo = createMockMosqueRepo();
    const entity = makeMosqueEntity();
    const ownerCtx = { userId: "u1", tenantId: VALID_UUID, role: "OWNER" };
    const adminCtx = { userId: "sa", role: "SUPER_ADMIN" };

    // Act & Assert: GetMosqueProfileUseCase
    const getUC = new GetMosqueProfileUseCase(repo);
    expect((await getUC.execute({ context: null })).getError().statusCode).toBe(
      401,
    );

    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(null));
    expect(
      (
        await getUC.execute({ context: ownerCtx, mosqueId: VALID_UUID })
      ).getError().statusCode,
    ).toBe(404);

    vi.mocked(repo.getById).mockResolvedValueOnce(
      Result.fail(new ApiError("Err", { statusCode: 500 })),
    );
    expect(
      (await getUC.execute({ context: ownerCtx, mosqueId: VALID_UUID }))
        .isFailure,
    ).toBe(true);

    vi.mocked(repo.getMyMosqueProfile).mockResolvedValueOnce(
      Result.fail(new ApiError("Err", { statusCode: 500 })),
    );
    expect((await getUC.execute({ context: ownerCtx })).isFailure).toBe(true);

    vi.mocked(repo.getMyMosqueProfile).mockResolvedValueOnce(Result.ok(entity));
    expect((await getUC.execute({ context: ownerCtx })).getValue().slug).toBe(
      "masjid-al-ikhlas",
    );

    // Act & Assert: UpdateMosqueProfileUseCase
    const updateUC = new UpdateMosqueProfileUseCase(repo);
    expect(
      (await updateUC.execute({ context: null, dto: {} })).getError()
        .statusCode,
    ).toBe(401);

    vi.mocked(repo.updateById).mockResolvedValueOnce(Result.ok(entity));
    expect(
      (
        await updateUC.execute({
          context: adminCtx,
          mosqueId: VALID_UUID,
          dto: { name: "New" },
        })
      ).isSuccess,
    ).toBe(true);

    vi.mocked(repo.updateMyMosqueProfile).mockResolvedValueOnce(
      Result.fail(new ApiError("Conflict", { statusCode: 409 })),
    );
    expect(
      (
        await updateUC.execute({ context: ownerCtx, dto: { name: "New" } })
      ).getError().statusCode,
    ).toBe(409);

    // Act & Assert: PaginateMosquesUseCase
    const paginateUC = new PaginateMosquesUseCase(repo);
    expect(
      (
        await paginateUC.execute({
          context: ownerCtx,
          query: { page: 1, limit: 10 },
        })
      ).getError().statusCode,
    ).toBe(403);

    vi.mocked(repo.paginate).mockResolvedValueOnce(
      Result.fail(new ApiError("Err", { statusCode: 500 })),
    );
    expect(
      (
        await paginateUC.execute({
          context: adminCtx,
          query: { page: 1, limit: 10 },
        })
      ).isFailure,
    ).toBe(true);

    vi.mocked(repo.paginate).mockResolvedValueOnce(
      Result.ok({
        items: [entity],
        pagination: createPaginationMeta(1, 10, 1),
      }),
    );
    expect(
      (
        await paginateUC.execute({
          context: adminCtx,
          query: { page: 1, limit: 10 },
        })
      ).getValue().items,
    ).toHaveLength(1);
  });

  it("calls Golang API Gateway in MosqueRepository across all methods", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u1",
      tenantId: VALID_UUID,
      tenantSlug: "al-ikhlas",
      role: "OWNER",
      accessToken: "jwt-1",
    });
    const repo = new MosqueRepository("http://127.0.0.1:2000/");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const samplePayload = {
      id: VALID_UUID,
      name: "Masjid Al-Ikhlas",
      slug: "masjid-al-ikhlas",
      approval_threshold: 1000000,
    };

    // 1. getMyMosqueProfile ok & missing data
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: samplePayload }), { status: 200 }),
    );
    const meRes = await runWithContext({ requestId: "r1" }, () =>
      repo.getMyMosqueProfile(),
    );
    expect(meRes.isSuccess).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    expect((await repo.getMyMosqueProfile()).getError().statusCode).toBe(404);

    // 2. updateMyMosqueProfile ok & missing data
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: samplePayload }), { status: 200 }),
    );
    expect(
      (
        await repo.updateMyMosqueProfile({
          name: "Masjid Baru",
          customDomain: null,
          address: "Jl. 1",
          timezone: "Asia/Jakarta",
          approvalThreshold: 1000000,
          publicTransparencyEnabled: true,
          version: 1,
        })
      ).isSuccess,
    ).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    expect(
      (await repo.updateMyMosqueProfile({ name: "X" })).getError().statusCode,
    ).toBe(404);

    // 3. getById ok, 404 -> null, 500 -> error, empty data -> null
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: samplePayload }), { status: 200 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()?.name).toBe(
      "Masjid Al-Ikhlas",
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Not found" }), { status: 404 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()).toBeNull();

    fetchSpy.mockResolvedValueOnce(
      new Response("Err", { status: 500, statusText: "Err" }),
    );
    expect((await repo.getById(VALID_UUID)).isFailure).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()).toBeNull();

    // 4. updateById ok & missing data
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: samplePayload }), { status: 200 }),
    );
    expect((await repo.updateById(VALID_UUID, { name: "Y" })).isSuccess).toBe(
      true,
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    expect(
      (await repo.updateById(VALID_UUID, { name: "Y" })).getError().statusCode,
    ).toBe(404);

    // 5. paginate ok, invalid slug in item, & network error
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [samplePayload],
          meta: { pagination: { page: 1, limit: 10, total: 1 } },
        }),
        { status: 200 },
      ),
    );
    expect(
      (await repo.paginate({ page: 1, limit: 10 })).getValue().items,
    ).toHaveLength(1);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [{ id: "1", name: "X", slug: "takmirdigital" }],
        }),
        { status: 200 },
      ),
    );
    expect((await repo.paginate({ page: 1, limit: 10 })).isFailure).toBe(true);

    fetchSpy.mockRejectedValueOnce(new Error("Network down"));
    expect(
      (await repo.paginate({ page: 1, limit: 10 })).getError().statusCode,
    ).toBe(502);

    // 6. Negative: gateway errors for getMyMosqueProfile, updateMyMosqueProfile, updateById
    for (const fn of [
      () => repo.getMyMosqueProfile(),
      () => repo.updateMyMosqueProfile({ name: "X" }),
      () => repo.updateById(VALID_UUID, { name: "X" }),
    ]) {
      fetchSpy.mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Err" }), { status: 500 }),
      );
      expect((await fn()).isFailure).toBe(true);
    }
  });

  it("handles MosqueController, useMosqueApi hook, and BFF route handlers", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "sa",
      tenantId: VALID_UUID,
      role: "SUPER_ADMIN",
      accessToken: "jwt-1",
    });
    const repo = createMockMosqueRepo();
    const entity = makeMosqueEntity();
    vi.mocked(repo.getMyMosqueProfile).mockResolvedValue(Result.ok(entity));
    vi.mocked(repo.updateMyMosqueProfile).mockResolvedValue(Result.ok(entity));
    vi.mocked(repo.getById).mockResolvedValue(Result.ok(entity));
    vi.mocked(repo.updateById).mockResolvedValue(Result.ok(entity));
    vi.mocked(repo.paginate).mockResolvedValue(
      Result.ok({
        items: [entity],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    );

    const controller = new MosqueController({
      getMosqueProfileUseCase: new GetMosqueProfileUseCase(repo),
      updateMosqueProfileUseCase: new UpdateMosqueProfileUseCase(repo),
      paginateMosquesUseCase: new PaginateMosquesUseCase(repo),
    });

    // Act & Assert: Controller
    expect(
      (
        await controller.getProfileOrList(
          new Request("http://localhost/api/mosques"),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.getProfileOrList(
          new Request("http://localhost/api/mosques?scope=all"),
        )
      ).status,
    ).toBe(200);

    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValueOnce({
      userId: "u1",
      tenantId: VALID_UUID,
      role: "OWNER",
      accessToken: "jwt-1",
    });
    expect(
      (
        await controller.getProfileOrList(
          new Request("http://localhost/api/mosques?scope=all"),
        )
      ).status,
    ).toBe(403);

    expect(
      (
        await controller.updateMyProfile(
          new Request("http://localhost/api/mosques", {
            method: "PATCH",
            body: JSON.stringify({ approvalThreshold: 2000000 }),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.updateMyProfile(
          new Request("http://localhost/api/mosques", {
            method: "PATCH",
            body: JSON.stringify({ approvalThreshold: -1 }),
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
      (await controller.getById(new Request("http://localhost"), { id: "bad" }))
        .status,
    ).toBe(400);

    expect(
      (
        await controller.updateById(
          new Request("http://localhost", {
            method: "PATCH",
            body: JSON.stringify({ name: "Masjid B" }),
          }),
          { id: VALID_UUID },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.updateById(
          new Request("http://localhost", { method: "PATCH", body: "{}" }),
          { id: "bad" },
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await controller.updateById(
          new Request("http://localhost", {
            method: "PATCH",
            body: JSON.stringify({ approvalThreshold: -5 }),
          }),
          { id: VALID_UUID },
        )
      ).status,
    ).toBe(400);

    // Act & Assert: Hook + Route Handlers
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            success: true,
            message: "OK",
            data: { id: VALID_UUID },
          }),
          { status: 200 },
        ),
    );
    const { result } = renderHook(() => useMosqueApi());
    await act(async () => {
      await result.current.getMyProfile();
      await result.current.updateMyProfile({ name: "X" });
      await result.current.getById(VALID_UUID);
      await result.current.updateById(VALID_UUID, { name: "Y" });
    });
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: "Gagal",
          error: { code: "E" },
        }),
        { status: 400 },
      ),
    );
    await act(async () => {
      await expect(result.current.getMyProfile()).rejects.toThrow(/Gagal/);
    });
    expect(result.current.error).toBe("Gagal");

    // Route handlers
    expect(
      (
        await mosquesGet(new Request("http://localhost/api/mosques"))
      ).headers.get("x-request-id"),
    ).toBeTruthy();
    expect(
      (
        await mosquesPatch(
          new Request("http://localhost/api/mosques", {
            method: "PATCH",
            body: "{}",
          }),
        )
      ).headers.get("x-request-id"),
    ).toBeTruthy();
    expect(
      (
        await mosqueByIdGet(new Request("http://localhost"), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await mosqueByIdPatch(
          new Request("http://localhost", { method: "PATCH", body: "{}" }),
          { params: Promise.resolve({ id: "bad" }) },
        )
      ).status,
    ).toBe(400);
  });
});
