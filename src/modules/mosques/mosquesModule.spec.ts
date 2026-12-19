import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GET as mosqueByIdGet,
  PATCH as mosqueByIdPatch,
} from "@/app/api/mosques/[id]/route";
import { PATCH as mosqueStatusPatch } from "@/app/api/mosques/[id]/status/route";
import {
  GET as mosquesGet,
  PATCH as mosquesPatch,
} from "@/app/api/mosques/route";
import { POST as mosquesSyncPost } from "@/app/api/mosques/sync/route";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { runWithContext } from "@/libs/requestContext";
import * as AuthContextModule from "@/security/AuthContext";
import { GetMosqueProfileUseCase } from "./application/usecases/GetMosqueProfileUseCase";
import { PaginateMosquesUseCase } from "./application/usecases/PaginateMosquesUseCase";
import { SyncMosquesUseCase } from "./application/usecases/SyncMosquesUseCase";
import { UpdateMosqueProfileUseCase } from "./application/usecases/UpdateMosqueProfileUseCase";
import { UpdateMosqueStatusUseCase } from "./application/usecases/UpdateMosqueStatusUseCase";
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

  it("memetakan field takmir-fund (mosqueName/Code/Type/Plan) dan mengeksekusi status & sync (Triple-A positif & negatif)", async () => {
    // Arrange — Mapper dengan payload takmir-fund (Musholla)
    const mushollaMapped = MosqueMapper.toDomain({
      id: VALID_UUID,
      mosque_name: "Musholla Nurul Iman",
      mosque_code: "MSH-TNG-009",
      mosque_type: "MUSHOLLA",
      slug: "nurul-iman",
      custom_domain: "kas.nuruliman.or.id",
      custom_domain_status: "VERIFIED",
      address: "Jl. Imam Bonjol No. 9",
      subscription_plan: "Pro SaaS",
      monthly_transactions: 145,
      status: "ACTIVE",
    });

    // Assert — Mapper
    expect(mushollaMapped.isSuccess).toBe(true);
    const dto = MosqueMapper.toResponseDTO(mushollaMapped.getValue());
    expect(dto.mosqueName).toBe("Musholla Nurul Iman");
    expect(dto.mosqueCode).toBe("MSH-TNG-009");
    expect(dto.mosqueType).toBe("MUSHOLLA");
    expect(dto.subscriptionPlan).toBe("Pro SaaS");
    expect(dto.monthlyTransactions).toBe(145);

    // Arrange — UseCases (UpdateMosqueStatusUseCase & SyncMosquesUseCase)
    const entity = makeMosqueEntity();
    const repo: IMosqueRepository = {
      ...createMockMosqueRepo(),
      updateStatus: vi.fn().mockResolvedValue(Result.ok(entity)),
      syncMosques: vi.fn().mockResolvedValue(
        Result.ok({
          syncedCount: 12,
          createdCount: 2,
          updatedCount: 10,
          syncedAt: "2026-12-18T00:00:00Z",
        }),
      ),
    };
    const statusUC = new UpdateMosqueStatusUseCase(repo);
    const syncUC = new SyncMosquesUseCase(repo);

    const ownerCtx = { userId: "u1", tenantId: VALID_UUID, role: "OWNER" };
    const adminCtx = { userId: "sa", role: "SUPER_ADMIN" };

    // Act & Assert — Negatif: OWNER ditolak 403 untuk status & sync
    expect(
      (
        await statusUC.execute({
          context: ownerCtx,
          mosqueId: VALID_UUID,
          dto: { status: "SUSPENDED" },
        })
      ).getError().statusCode,
    ).toBe(403);
    expect(
      (await syncUC.execute({ context: ownerCtx })).getError().statusCode,
    ).toBe(403);

    // Act & Assert — Positif: SUPER_ADMIN sukses status & sync
    expect(
      (
        await statusUC.execute({
          context: adminCtx,
          mosqueId: VALID_UUID,
          dto: { status: "SUSPENDED" },
        })
      ).isSuccess,
    ).toBe(true);
    const syncOk = await syncUC.execute({ context: adminCtx });
    expect(syncOk.isSuccess).toBe(true);
    expect(syncOk.getValue().syncedCount).toBe(12);

    // Act & Assert — MosqueRepository panggilan ke /api/v1/tenants/{id}/status & /api/v1/tenants/sync
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "sa",
      role: "SUPER_ADMIN",
      accessToken: "jwt-sa",
    });
    const liveRepo = new MosqueRepository("http://127.0.0.1:2000");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: VALID_UUID,
            mosque_name: "Masjid Agung Al-Ikhlas",
            slug: "al-ikhlas",
            status: "SUSPENDED",
          },
        }),
        { status: 200 },
      ),
    );
    const repoStatusRes = await liveRepo.updateStatus(VALID_UUID, {
      status: "SUSPENDED",
    });
    expect(repoStatusRes.isSuccess).toBe(true);
    expect(fetchSpy).toHaveBeenLastCalledWith(
      `http://127.0.0.1:2000/api/v1/tenants/${VALID_UUID}/status`,
      expect.objectContaining({ method: "PATCH" }),
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { synced_count: 5, created_count: 1, updated_count: 4 },
        }),
        { status: 200 },
      ),
    );
    const repoSyncRes = await liveRepo.syncMosques();
    expect(repoSyncRes.isSuccess).toBe(true);
    expect(repoSyncRes.getValue().syncedCount).toBe(5);
    expect(fetchSpy).toHaveBeenLastCalledWith(
      "http://127.0.0.1:2000/api/v1/tenants/sync",
      expect.objectContaining({ method: "POST" }),
    );

    // Act & Assert — BFF Route Handlers ([id]/status & /sync)
    expect(
      (
        await mosqueStatusPatch(
          new Request("http://localhost", {
            method: "PATCH",
            body: JSON.stringify({ status: "SUSPENDED" }),
          }),
          { params: Promise.resolve({ id: "bad-uuid" }) },
        )
      ).status,
    ).toBe(400);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { synced_count: 3 } }), {
        status: 200,
      }),
    );
    expect(
      (
        await mosquesSyncPost(
          new Request("http://localhost/api/mosques/sync", { method: "POST" }),
        )
      ).status,
    ).toBe(200);
  });

  it("memetakan response asli GET /api/v1/tenants (data.items, tenant_id, plan_code, region, total) secara akurat", async () => {
    // Arrange — Fixture persis sesuai JSON Swagger Golang API Gateway
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "60e36512-4518-415c-81b1-94466eaa8fbc",
      role: "SUPER_ADMIN",
      accessToken: "jwt-superadmin",
    });

    const liveGatewayResponse = {
      data: {
        items: [
          {
            tenant_id: "4245c3ad-ec9d-4ce3-bf85-1181915cc62c",
            slug: "ltmnu-mu-t2-367112100300002",
            timezone: "Asia/Jakarta",
            approval_threshold: 1000000,
            public_transparency_enabled: true,
            payment_gateway_config: {},
            status: "PENDING",
            activated_by: "60e36512-4518-415c-81b1-94466eaa8fbc",
            mosque_name: "Mushollah Birulwalidain",
            mosque_code: "LTMNU-MU-T2 367112100300002",
            mosque_type: "MUSHOLLA",
            address: "Jl. H. Djanim. No. 99",
            region: "Karang Timur, Karang Tengah",
            latitude: -6.228449,
            longitude: 106.722251,
            synced_at: "2026-12-17T17:50:58.698373Z",
            plan_code: "FREE",
            subscription_status: "INACTIVE",
            created_at: "2026-12-17T17:50:58.698373Z",
            updated_at: "2026-12-17T17:50:58.698373Z",
          },
        ],
        page: 1,
        limit: 20,
        total: 3,
        total_pages: 1,
      },
      meta: {
        request_id: "req_01a28524-6118-7102-922f-344fec64b42b",
      },
      success: true,
    };

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(liveGatewayResponse), { status: 200 }),
      );
    const repo = new MosqueRepository("http://127.0.0.1:2000");

    // Act
    const result = await repo.paginate({ page: 1, limit: 20 });

    // Assert — Pagination & headers (Cookie takmir_session + Authorization diteruskan)
    expect(result.isSuccess).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:2000/api/v1/tenants?page=1&limit=20",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Bearer jwt-superadmin",
          Cookie: expect.stringContaining("jwt-superadmin"),
        }),
      }),
    );

    const paginated = result.getValue();
    expect(paginated.pagination.page).toBe(1);
    expect(paginated.pagination.limit).toBe(20);
    expect(paginated.pagination.total).toBe(3);
    expect(paginated.items).toHaveLength(1);

    const firstItem = paginated.items[0];
    expect(firstItem).toBeDefined();
    if (!firstItem) return;
    const firstDto = MosqueMapper.toResponseDTO(firstItem);
    expect(firstDto.id).toBe("4245c3ad-ec9d-4ce3-bf85-1181915cc62c");
    expect(firstDto.name).toBe("Mushollah Birulwalidain");
    expect(firstDto.mosqueCode).toBe("LTMNU-MU-T2 367112100300002");
    expect(firstDto.mosqueType).toBe("MUSHOLLA");
    expect(firstDto.slug).toBe("ltmnu-mu-t2-367112100300002");
    expect(firstDto.region).toBe("Karang Timur, Karang Tengah");
    expect(firstDto.latitude).toBe(-6.228449);
    expect(firstDto.longitude).toBe(106.722251);
    expect(firstDto.status).toBe("PENDING");
    expect(firstDto.planCode).toBe("FREE");
    expect(firstDto.subscriptionStatus).toBe("INACTIVE");
    expect(firstDto.activatedBy).toBe("60e36512-4518-415c-81b1-94466eaa8fbc");
    expect(firstDto.syncedAt).toBe("2026-12-17T17:50:58.698373Z");
    expect(firstDto.customDomain).toBeNull();
    expect(firstDto.customDomainStatus).toBe("UNCONFIGURED");
  });

  it("memetakan seluruh field master takmir-digital pada MosqueMapper.toDomain (positif & fallback negatif)", () => {
    // Arrange
    const fullMasterPayload = {
      tenant_id: VALID_UUID,
      mosque_name: "Masjid Agung Al-Ikhlas (Demo)",
      popular_name: "Masjid Agung Al-Ikhlas",
      ltmnu_code: "LTMNU-MA-T2 36710100001",
      mosque_type: "MASJID",
      slug: "demo-al-ikhlas",
      simas_registered: true,
      simas_number: "01.4.13.02.0001",
      founded_year: 1998,
      district_code: "367101",
      district_name: "Tangerang",
      sub_district_code: "3671011001",
      sub_district_name: "Sukasari",
      full_address: "Jl. Raya Merdeka No. 12, Sukasari",
      postal_code: "15111",
      typology: "Masjid Agung",
      capacity: 1500,
      ke_nuan_identity: "Aswaja An-Nahdliyah",
      verification_status: "TERVERIFIKASI",
      publication_status: "DISETUJUI",
      completion_percentage: 95,
      phone: "021-5551234",
      email: "dkm@alikhlas.or.id",
      google_maps_url: "https://maps.google.com/?q=-6.178,106.631",
      latitude: -6.178,
      longitude: 106.631,
      timezone: "Asia/Jakarta",
      approval_threshold: 2500000,
      public_transparency_enabled: true,
      status: "ACTIVE",
      plan_code: "PRO",
      subscription_status: "ACTIVE",
    };

    // Act
    const entityRes = MosqueMapper.toDomain(fullMasterPayload);
    expect(entityRes.isSuccess).toBe(true);
    const dto = MosqueMapper.toResponseDTO(entityRes.getValue());

    // Assert (Positif)
    expect(dto.ltmnuCode).toBe("LTMNU-MA-T2 36710100001");
    expect(dto.popularName).toBe("Masjid Agung Al-Ikhlas");
    expect(dto.simasRegistered).toBe(true);
    expect(dto.simasNumber).toBe("01.4.13.02.0001");
    expect(dto.foundedYear).toBe(1998);
    expect(dto.districtName).toBe("Tangerang");
    expect(dto.subDistrictName).toBe("Sukasari");
    expect(dto.fullAddress).toBe("Jl. Raya Merdeka No. 12, Sukasari");
    expect(dto.postalCode).toBe("15111");
    expect(dto.typology).toBe("Masjid Agung");
    expect(dto.capacity).toBe(1500);
    expect(dto.keNuanIdentity).toBe("Aswaja An-Nahdliyah");
    expect(dto.verificationStatus).toBe("TERVERIFIKASI");
    expect(dto.publicationStatus).toBe("DISETUJUI");
    expect(dto.completionPercentage).toBe(95);
    expect(dto.phone).toBe("021-5551234");
    expect(dto.email).toBe("dkm@alikhlas.or.id");
    expect(dto.googleMapsUrl).toBe("https://maps.google.com/?q=-6.178,106.631");

    // Arrange & Act (Negatif — payload minimal tanpa field opsional)
    const minimalEntityRes = MosqueMapper.toDomain({
      id: VALID_UUID,
      name: "Musholla Minimal",
      slug: "musholla-minimal",
    });
    expect(minimalEntityRes.isSuccess).toBe(true);
    const minimalDto = MosqueMapper.toResponseDTO(minimalEntityRes.getValue());

    // Assert (Negatif)
    expect(minimalDto.simasRegistered).toBe(false);
    expect(minimalDto.simasNumber).toBeNull();
    expect(minimalDto.foundedYear).toBeNull();
    expect(minimalDto.districtName).toBeNull();
    expect(minimalDto.completionPercentage).toBe(0);
  });
});
