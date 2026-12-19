import { describe, expect, it } from "vitest";
import { UserAuthorizationPolicy } from "./UserAuthorizationPolicy";

describe("UserAuthorizationPolicy", () => {
  it("allows OWNER to invite and manage members, but denies TREASURER and AUDITOR", () => {
    expect(
      UserAuthorizationPolicy.canManageMembers({
        userId: "u1",
        tenantId: "t1",
        role: "OWNER",
      }).isSuccess,
    ).toBe(true);

    const treasurerRes = UserAuthorizationPolicy.canManageMembers({
      userId: "u2",
      tenantId: "t1",
      role: "TREASURER",
    });
    expect(treasurerRes.isFailure).toBe(true);
    expect(treasurerRes.getError().code).toBe("ERR_FORBIDDEN_USER_MANAGEMENT");

    expect(
      UserAuthorizationPolicy.canManageMembers({
        userId: "u3",
        tenantId: "t1",
        role: "AUDITOR",
      }).isFailure,
    ).toBe(true);
  });

  it("allows TREASURER and AUDITOR to read members list, but denies STAFF", () => {
    expect(
      UserAuthorizationPolicy.canReadMembers({
        userId: "u2",
        tenantId: "t1",
        role: "TREASURER",
      }).isSuccess,
    ).toBe(true);

    expect(
      UserAuthorizationPolicy.canReadMembers({
        userId: "u3",
        tenantId: "t1",
        role: "AUDITOR",
      }).isSuccess,
    ).toBe(true);

    expect(
      UserAuthorizationPolicy.canReadMembers({
        userId: "u4",
        tenantId: "t1",
        role: "STAFF",
      }).isFailure,
    ).toBe(true);
  });
});
