import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DELETE as userByIdDelete,
  GET as userByIdGet,
  PATCH as userByIdPatch,
} from "@/app/api/users/[id]/route";
import { GET as usersGet, POST as usersPost } from "@/app/api/users/route";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { runWithContext } from "@/libs/requestContext";
import * as AuthContextModule from "@/security/AuthContext";
import { DeactivateUserUseCase } from "./application/usecases/DeactivateUserUseCase";
import { GetUserByIdUseCase } from "./application/usecases/GetUserByIdUseCase";
import { InviteUserUseCase } from "./application/usecases/InviteUserUseCase";
import { PaginateUsersUseCase } from "./application/usecases/PaginateUsersUseCase";
import { UpdateUserRoleUseCase } from "./application/usecases/UpdateUserRoleUseCase";
import { UserMemberEntity } from "./domain/entities/UserMemberEntity";
import type { IUserRepository } from "./domain/interfaces/IUserRepository";
import { UserMapper } from "./domain/mappers/UserMapper";
import { UserAuthorizationPolicy } from "./domain/policies/UserAuthorizationPolicy";
import { UserController } from "./infrastructure/http/UserController";
import { UserRepository } from "./infrastructure/repo/UserRepository";
import {
  inviteUserSchema,
  updateUserRoleSchema,
} from "./infrastructure/validators/user.validator";
import { useUserApi } from "./presentation/hooks/useUserApi";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

function makeMember(id = VALID_UUID) {
  return UserMemberEntity.create({
    id,
    userId: "u-member",
    fullName: "Ustadz Hasan",
    email: "hasan@masjid.id",
    phone: "08123456789",
    role: "TREASURER",
    isActive: true,
    joinedAt: new Date("2026-01-01T00:00:00Z"),
  });
}

function createMockUserRepo(): IUserRepository {
  return {
    paginate: vi.fn(),
    getById: vi.fn(),
    invite: vi.fn(),
    updateRole: vi.fn(),
    deactivate: vi.fn(),
  };
}

describe("Users Module Full Suite (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates user.validator.ts schemas for positive and negative cases", () => {
    // Arrange & Act & Assert
    expect(
      inviteUserSchema.safeParse({
        fullName: "Ahmad",
        email: "ahmad@masjid.id",
        role: "TREASURER",
      }).success,
    ).toBe(true);
    expect(
      inviteUserSchema.safeParse({
        fullName: "A",
        email: "bad",
        role: "INVALID_ROLE",
      }).success,
    ).toBe(false);
    expect(
      updateUserRoleSchema.safeParse({ role: "AUDITOR", isActive: false })
        .success,
    ).toBe(true);
  });

  it("maps UserMapper and checks UserAuthorizationPolicy unauthenticated paths", () => {
    // Arrange & Act
    const mapped = UserMapper.toDomain({
      id: VALID_UUID,
      user_id: "u1",
      full_name: "Budi",
      email: "budi@masjid.id",
      role: "STAFF",
      is_active: false,
      joined_at: "2026-01-01T00:00:00Z",
    });

    // Assert
    expect(mapped.userId).toBe("u1");
    expect(mapped.fullName).toBe("Budi");
    expect(mapped.isActive).toBe(false);
    expect(mapped.phone).toBeNull();
    expect(
      UserAuthorizationPolicy.canReadMembers(null).getError().statusCode,
    ).toBe(401);
    expect(
      UserAuthorizationPolicy.canManageMembers(null).getError().statusCode,
    ).toBe(401);
  });

  it("executes Paginate, GetById, Invite, UpdateRole, and Deactivate UseCases", async () => {
    // Arrange
    const repo = createMockUserRepo();
    const member = makeMember();
    const ownerCtx = { userId: "owner-1", tenantId: "t1", role: "OWNER" };
    const staffCtx = { userId: "staff-1", tenantId: "t1", role: "STAFF" };

    // Paginate
    const paginateUC = new PaginateUsersUseCase(repo);
    expect(
      (
        await paginateUC.execute({
          context: staffCtx,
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
          context: ownerCtx,
          query: { page: 1, limit: 10 },
        })
      ).isFailure,
    ).toBe(true);
    vi.mocked(repo.paginate).mockResolvedValueOnce(
      Result.ok({
        items: [member],
        pagination: createPaginationMeta(1, 10, 1),
      }),
    );
    expect(
      (
        await paginateUC.execute({
          context: ownerCtx,
          query: { page: 1, limit: 10 },
        })
      ).getValue().items,
    ).toHaveLength(1);

    // GetById
    const getUC = new GetUserByIdUseCase(repo);
    expect(
      (await getUC.execute({ context: null, id: VALID_UUID })).getError()
        .statusCode,
    ).toBe(401);
    vi.mocked(repo.getById).mockResolvedValueOnce(
      Result.fail(new ApiError("Err", { statusCode: 500 })),
    );
    expect(
      (await getUC.execute({ context: ownerCtx, id: VALID_UUID })).isFailure,
    ).toBe(true);
    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(null));
    expect(
      (await getUC.execute({ context: ownerCtx, id: VALID_UUID })).getError()
        .statusCode,
    ).toBe(404);
    vi.mocked(repo.getById).mockResolvedValueOnce(Result.ok(member));
    expect(
      (await getUC.execute({ context: ownerCtx, id: VALID_UUID })).getValue()
        .email,
    ).toBe("hasan@masjid.id");

    // Invite
    const inviteUC = new InviteUserUseCase(repo);
    expect(
      (
        await inviteUC.execute({
          context: staffCtx,
          dto: { fullName: "A", email: "a@m.id", role: "STAFF" },
        })
      ).getError().statusCode,
    ).toBe(403);
    vi.mocked(repo.invite).mockResolvedValueOnce(
      Result.fail(new ApiError("Conflict", { statusCode: 409 })),
    );
    expect(
      (
        await inviteUC.execute({
          context: ownerCtx,
          dto: { fullName: "A", email: "a@m.id", role: "STAFF" },
        })
      ).getError().statusCode,
    ).toBe(409);
    vi.mocked(repo.invite).mockResolvedValueOnce(Result.ok(member));
    expect(
      (
        await inviteUC.execute({
          context: ownerCtx,
          dto: {
            fullName: " Hasan ",
            email: " Hasan@Masjid.ID ",
            phone: " ",
            role: "TREASURER",
          },
        })
      ).isSuccess,
    ).toBe(true);

    // UpdateRole
    const updateUC = new UpdateUserRoleUseCase(repo);
    expect(
      (
        await updateUC.execute({
          context: staffCtx,
          id: VALID_UUID,
          dto: { role: "OWNER" },
        })
      ).getError().statusCode,
    ).toBe(403);
    vi.mocked(repo.updateRole).mockResolvedValueOnce(
      Result.fail(new ApiError("Err", { statusCode: 500 })),
    );
    expect(
      (
        await updateUC.execute({
          context: ownerCtx,
          id: VALID_UUID,
          dto: { role: "AUDITOR" },
        })
      ).isFailure,
    ).toBe(true);

    // Deactivate
    const deactivateUC = new DeactivateUserUseCase(repo);
    expect(
      (
        await deactivateUC.execute({ context: staffCtx, id: VALID_UUID })
      ).getError().statusCode,
    ).toBe(403);
    expect(
      (
        await deactivateUC.execute({ context: ownerCtx, id: "owner-1" })
      ).getError().code,
    ).toBe("ERR_CANNOT_DEACTIVATE_SELF");
    vi.mocked(repo.deactivate).mockResolvedValueOnce(
      Result.fail(new ApiError("Err", { statusCode: 500 })),
    );
    expect(
      (await deactivateUC.execute({ context: ownerCtx, id: VALID_UUID }))
        .isFailure,
    ).toBe(true);
    vi.mocked(repo.deactivate).mockResolvedValueOnce(Result.ok(undefined));
    expect(
      (
        await deactivateUC.execute({ context: ownerCtx, id: VALID_UUID })
      ).getValue().deactivated,
    ).toBe(true);
  });

  it("calls Golang API Gateway in UserRepository across all methods", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "owner-1",
      tenantId: "t1",
      tenantSlug: "al-ikhlas",
      role: "OWNER",
      accessToken: "jwt-1",
    });
    const repo = new UserRepository("http://127.0.0.1:2000/");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const sample = {
      id: VALID_UUID,
      full_name: "Hasan",
      email: "hasan@masjid.id",
      role: "TREASURER",
    };

    // 1. paginate ok & error
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [sample],
          meta: { pagination: { page: 1, limit: 10, total: 1 } },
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
      new Response("Err", { status: 500, statusText: "Err" }),
    );
    expect((await repo.paginate({ page: 1, limit: 10 })).isFailure).toBe(true);

    // 2. getById ok, 404, 500, empty
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: sample }), { status: 200 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()?.email).toBe(
      "hasan@masjid.id",
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 404 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()).toBeNull();

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Err" }), { status: 500 }),
    );
    expect((await repo.getById(VALID_UUID)).isFailure).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    expect((await repo.getById(VALID_UUID)).getValue()).toBeNull();

    // 3. invite ok & missing data
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: sample }), { status: 201 }),
    );
    expect(
      (
        await repo.invite({
          fullName: "Hasan",
          email: "h@m.id",
          phone: "0812",
          role: "TREASURER",
        })
      ).isSuccess,
    ).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 201 }),
    );
    expect(
      (
        await repo.invite({
          fullName: "Hasan",
          email: "h@m.id",
          role: "TREASURER",
        })
      ).getError().statusCode,
    ).toBe(502);

    // 4. updateRole ok & missing data
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: sample }), { status: 200 }),
    );
    expect(
      (await repo.updateRole(VALID_UUID, { role: "AUDITOR", isActive: true }))
        .isSuccess,
    ).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 }),
    );
    expect(
      (await repo.updateRole(VALID_UUID, { role: "AUDITOR" })).getError()
        .statusCode,
    ).toBe(404);

    // 5. deactivate ok & network error
    fetchSpy.mockResolvedValueOnce(new Response("", { status: 200 }));
    expect((await repo.deactivate(VALID_UUID)).isSuccess).toBe(true);

    fetchSpy.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    expect((await repo.deactivate(VALID_UUID)).getError().statusCode).toBe(502);

    // 6. Negative: gateway errors for invite and updateRole
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Err" }), { status: 400 }),
    );
    expect(
      (await repo.invite({ fullName: "H", email: "h@m.id", role: "STAFF" }))
        .isFailure,
    ).toBe(true);

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Err" }), { status: 400 }),
    );
    expect(
      (await repo.updateRole(VALID_UUID, { role: "STAFF" })).isFailure,
    ).toBe(true);
  });

  it("verifies UserController fieldGuard sanitization, useUserApi hook, and BFF routes", async () => {
    // Arrange
    const repo = createMockUserRepo();
    const member = makeMember();
    vi.mocked(repo.paginate).mockResolvedValue(
      Result.ok({
        items: [member],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    );
    vi.mocked(repo.getById).mockResolvedValue(Result.ok(member));
    vi.mocked(repo.invite).mockResolvedValue(Result.ok(member));
    vi.mocked(repo.updateRole).mockResolvedValue(Result.ok(member));
    vi.mocked(repo.deactivate).mockResolvedValue(Result.ok(undefined));

    const controller = new UserController({
      paginateUsersUseCase: new PaginateUsersUseCase(repo),
      getUserByIdUseCase: new GetUserByIdUseCase(repo),
      inviteUserUseCase: new InviteUserUseCase(repo),
      updateUserRoleUseCase: new UpdateUserRoleUseCase(repo),
      deactivateUserUseCase: new DeactivateUserUseCase(repo),
    });

    // Act & Assert: AUDITOR sees sanitized member WITHOUT phone (fieldGuard!)
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "aud-1",
      tenantId: "t1",
      role: "AUDITOR",
      accessToken: "jwt-aud",
    });
    const audListRes = await controller.paginate(
      new Request("http://localhost/api/users?isActive=true"),
    );
    const audListBody = await audListRes.json();
    expect(audListRes.status).toBe(200);
    expect(audListBody.data[0]).not.toHaveProperty("phone");

    const audDetailRes = await controller.getById(
      new Request("http://localhost"),
      {
        id: VALID_UUID,
      },
    );
    expect((await audDetailRes.json()).data).not.toHaveProperty("phone");

    // Act & Assert: OWNER sees phone and can invite/update/deactivate
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "owner-1",
      tenantId: "t1",
      role: "OWNER",
      accessToken: "jwt-owner",
    });

    expect(
      (
        await controller.paginate(
          new Request("http://localhost/api/users?isActive=false"),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.invite(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({
              fullName: "A",
              email: "bad",
              role: "STAFF",
            }),
          }),
        )
      ).status,
    ).toBe(400);
    const invOk = await controller.invite(
      new Request("http://localhost", {
        method: "POST",
        body: JSON.stringify({
          fullName: "Hasan",
          email: "hasan@masjid.id",
          role: "TREASURER",
        }),
      }),
    );
    expect(invOk.status).toBe(201);
    expect((await invOk.json()).data.phone).toBe("08123456789");

    expect(
      (await controller.getById(new Request("http://localhost"), { id: "bad" }))
        .status,
    ).toBe(400);
    expect(
      (
        await controller.updateRole(
          new Request("http://localhost", { method: "PATCH", body: "{}" }),
          { id: "bad" },
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await controller.updateRole(
          new Request("http://localhost", {
            method: "PATCH",
            body: JSON.stringify({ role: "BAD" }),
          }),
          { id: VALID_UUID },
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await controller.updateRole(
          new Request("http://localhost", {
            method: "PATCH",
            body: JSON.stringify({ role: "AUDITOR" }),
          }),
          { id: VALID_UUID },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await controller.deactivate(new Request("http://localhost"), {
          id: "bad",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await controller.deactivate(new Request("http://localhost"), {
          id: VALID_UUID,
        })
      ).status,
    ).toBe(200);

    // Negative: STAFF forbidden on paginate, invite, getById, updateRole
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "staff-1",
      tenantId: "t1",
      role: "STAFF",
      accessToken: "jwt-staff",
    });
    expect(
      (await controller.paginate(new Request("http://localhost/api/users")))
        .status,
    ).toBe(403);
    expect(
      (
        await controller.invite(
          new Request("http://localhost", {
            method: "POST",
            body: JSON.stringify({
              fullName: "Hasan",
              email: "hasan@masjid.id",
              role: "STAFF",
            }),
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await controller.getById(new Request("http://localhost"), {
          id: VALID_UUID,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await controller.updateRole(
          new Request("http://localhost", {
            method: "PATCH",
            body: JSON.stringify({ role: "AUDITOR" }),
          }),
          { id: VALID_UUID },
        )
      ).status,
    ).toBe(403);

    // Hook + Route Handlers
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(
        async () =>
          new Response(
            JSON.stringify({ success: true, message: "OK", data: [] }),
            { status: 200 },
          ),
      );
    const { result } = renderHook(() => useUserApi());
    await act(async () => {
      await result.current.paginate({ page: 1, limit: 10 });
      await result.current.invite({
        fullName: "A",
        email: "a@m.id",
        role: "STAFF",
      });
      await result.current.updateRole(VALID_UUID, { role: "AUDITOR" });
      await result.current.deactivate(VALID_UUID);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(4);

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: "Ditolak",
          error: { code: "E" },
        }),
        { status: 403 },
      ),
    );
    await act(async () => {
      await expect(result.current.paginate()).rejects.toThrow(/Ditolak/);
    });
    expect(result.current.error).toBe("Ditolak");

    // Route handlers
    expect(
      (await usersGet(new Request("http://localhost/api/users"))).headers.get(
        "x-request-id",
      ),
    ).toBeTruthy();
    expect(
      (
        await usersPost(
          new Request("http://localhost/api/users", {
            method: "POST",
            body: "{}",
          }),
        )
      ).headers.get("x-request-id"),
    ).toBeTruthy();
    expect(
      (
        await userByIdGet(new Request("http://localhost"), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await userByIdPatch(
          new Request("http://localhost", { method: "PATCH", body: "{}" }),
          { params: Promise.resolve({ id: "bad" }) },
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await userByIdDelete(new Request("http://localhost"), {
          params: Promise.resolve({ id: "bad" }),
        })
      ).status,
    ).toBe(400);
  });
});
