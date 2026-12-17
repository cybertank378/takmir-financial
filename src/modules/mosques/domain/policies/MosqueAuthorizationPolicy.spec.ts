import { describe, expect, it } from "vitest";
import { MosqueAuthorizationPolicy } from "./MosqueAuthorizationPolicy";

describe("MosqueAuthorizationPolicy", () => {
  it("allows OWNER and SUPER_ADMIN to update approvalThreshold and publicTransparencyEnabled", () => {
    const ownerRes = MosqueAuthorizationPolicy.canUpdateProfile(
      { userId: "u1", tenantId: "t1", role: "OWNER" },
      { approvalThreshold: 5000000, publicTransparencyEnabled: true },
    );
    expect(ownerRes.isSuccess).toBe(true);

    const superAdminRes = MosqueAuthorizationPolicy.canUpdateProfile(
      { userId: "sa", role: "SUPER_ADMIN" },
      { approvalThreshold: 10000000 },
      "t2",
    );
    expect(superAdminRes.isSuccess).toBe(true);
  });

  it("denies TREASURER from updating governance fields but allows general profile fields", () => {
    const governanceRes = MosqueAuthorizationPolicy.canUpdateProfile(
      { userId: "u2", tenantId: "t1", role: "TREASURER" },
      { approvalThreshold: 1000000 },
    );
    expect(governanceRes.isFailure).toBe(true);
    expect(governanceRes.getError().code).toBe(
      "ERR_FORBIDDEN_GOVERNANCE_UPDATE",
    );

    const transparencyRes = MosqueAuthorizationPolicy.canUpdateProfile(
      { userId: "u2", tenantId: "t1", role: "TREASURER" },
      { publicTransparencyEnabled: false },
    );
    expect(transparencyRes.isFailure).toBe(true);

    const generalRes = MosqueAuthorizationPolicy.canUpdateProfile(
      { userId: "u2", tenantId: "t1", role: "TREASURER" },
      { address: "Jl. Raya No. 10" },
    );
    expect(generalRes.isSuccess).toBe(true);
  });

  it("restricts paginateAll strictly to SUPER_ADMIN", () => {
    expect(
      MosqueAuthorizationPolicy.canPaginateAll({
        userId: "u1",
        tenantId: "t1",
        role: "OWNER",
      }).isFailure,
    ).toBe(true);

    expect(
      MosqueAuthorizationPolicy.canPaginateAll({
        userId: "sa",
        role: "SUPER_ADMIN",
      }).isSuccess,
    ).toBe(true);
  });
});
