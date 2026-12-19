import { describe, expect, it } from "vitest";
import { Permissions } from "./Permissions";
import { evaluatePolicy } from "./policyEngine";

describe("policyEngine", () => {
  it("returns 401 when user context is missing", async () => {
    const result = await evaluatePolicy(null, Permissions.JOURNALS_READ);
    expect(result.isFailure).toBe(true);
    expect(result.getError().statusCode).toBe(401);
  });

  it("allows OWNER to approve journals but denies TREASURER", async () => {
    const ownerResult = await evaluatePolicy(
      { userId: "u1", tenantId: "t1", role: "OWNER" },
      Permissions.JOURNALS_APPROVE,
    );
    expect(ownerResult.isSuccess).toBe(true);

    const treasurerResult = await evaluatePolicy(
      { userId: "u2", tenantId: "t1", role: "TREASURER" },
      Permissions.JOURNALS_APPROVE,
    );
    expect(treasurerResult.isFailure).toBe(true);
    expect(treasurerResult.getError().statusCode).toBe(403);
  });

  it("enforces tenant isolation for non-SUPER_ADMIN roles", async () => {
    const crossTenant = await evaluatePolicy(
      { userId: "u1", tenantId: "tenant-a", role: "OWNER" },
      Permissions.JOURNALS_READ,
      { targetTenantId: "tenant-b" },
    );
    expect(crossTenant.isFailure).toBe(true);
    expect(crossTenant.getError().code).toBe("ERR_TENANT_SCOPE_VIOLATION");

    const superAdminMosques = await evaluatePolicy(
      { userId: "sa", role: "SUPER_ADMIN" },
      Permissions.MOSQUES_READ,
      { targetTenantId: "tenant-b" },
    );
    expect(superAdminMosques.isSuccess).toBe(true);

    const superAdminFinanceDenied = await evaluatePolicy(
      { userId: "sa", role: "SUPER_ADMIN" },
      Permissions.JOURNALS_READ,
      { targetTenantId: "tenant-b" },
    );
    expect(superAdminFinanceDenied.isFailure).toBe(true);
    expect(superAdminFinanceDenied.getError().statusCode).toBe(403);
  });
});
