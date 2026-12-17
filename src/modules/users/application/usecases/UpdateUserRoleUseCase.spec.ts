import { describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { UserMemberEntity } from "@/modules/users/domain/entities/UserMemberEntity";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UpdateUserRoleUseCase } from "./UpdateUserRoleUseCase";

function createMockUserRepo(): IUserRepository {
  return {
    paginate: vi.fn(),
    getById: vi.fn(),
    invite: vi.fn(),
    updateRole: vi.fn(),
    deactivate: vi.fn(),
  };
}

describe("UpdateUserRoleUseCase", () => {
  it("prevents OWNER from demoting themselves", async () => {
    const repo = createMockUserRepo();
    const useCase = new UpdateUserRoleUseCase(repo);

    const res = await useCase.execute({
      context: { userId: "owner-1", tenantId: "t1", role: "OWNER" },
      id: "owner-1",
      dto: { role: "STAFF" },
    });

    expect(res.isFailure).toBe(true);
    expect(res.getError().code).toBe("ERR_CANNOT_DEMOTE_SELF");
    expect(repo.updateRole).not.toHaveBeenCalled();
  });

  it("allows OWNER to update another member's role", async () => {
    const repo = createMockUserRepo();
    const updated = UserMemberEntity.create({
      id: "m2",
      userId: "u2",
      fullName: "Budi",
      email: "budi@masjid.id",
      role: "TREASURER",
      isActive: true,
      joinedAt: new Date("2026-01-01T00:00:00Z"),
    });
    vi.mocked(repo.updateRole).mockResolvedValue(Result.ok(updated));

    const useCase = new UpdateUserRoleUseCase(repo);
    const res = await useCase.execute({
      context: { userId: "owner-1", tenantId: "t1", role: "OWNER" },
      id: "m2",
      dto: { role: "TREASURER" },
    });

    expect(res.isSuccess).toBe(true);
    expect(res.getValue().role).toBe("TREASURER");
  });
});
