import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/libs/prisma";
import { serverLog } from "@/libs/serverLog";
import {
  getAuthContext,
  parseSessionCookie,
  requireAuthContext,
} from "./AuthContext";
import { logSecurityAudit } from "./auditLogger";
import { canAccess } from "./fieldGuard";
import { Permissions } from "./Permissions";
import { evaluatePolicy } from "./policyEngine";
import { getRolePermissions, hasRolePermission } from "./rbacConfig";
import { enforceTenantScope } from "./scopeGuard";
import { filterSidebarItems, getSidebarMenu } from "./sidebar/getSidebarMenu";

const cookieGetMock = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: cookieGetMock,
  })),
}));

function makeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256" })).toString(
    "base64url",
  );
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.sig`;
}

describe("Security Kernel Suite (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cookieGetMock.mockReset();
  });

  it("parses JSON and JWT session cookies and rejects expired or malformed tokens", async () => {
    // Arrange
    const futureSec = Math.floor(Date.now() / 1000) + 3600;
    const pastMs = Date.now() - 10_000;
    const validJson = JSON.stringify({
      userId: "u1",
      tenantId: "t1",
      role: "OWNER",
      accessToken: "tok",
      expiresAt: futureSec,
    });
    const expiredJson = JSON.stringify({
      userId: "u1",
      role: "OWNER",
      accessToken: "tok",
      expiresAt: pastMs,
    });
    const validJwt = makeJwt({
      sub: "u2",
      tenant_id: "t2",
      role: "TREASURER",
      exp: futureSec,
    });
    const unpaddedJwt = makeJwt({ sub: "u22", role: "OWNER" }); // exercise both pad===0 and pad!==0
    const expiredJwt = makeJwt({ user_id: "u3", role: "STAFF", exp: 1000 });

    // Act & Assert: parseSessionCookie
    expect(parseSessionCookie("")).toBeNull();
    expect(parseSessionCookie("not-json-or-jwt")).toBeNull();
    expect(parseSessionCookie("{bad-json")).toBeNull();
    expect(parseSessionCookie(JSON.stringify({ userId: "u1" }))).toBeNull();
    expect(parseSessionCookie(expiredJson)).toBeNull();
    expect(parseSessionCookie(validJson)?.userId).toBe("u1");

    expect(parseSessionCookie(validJwt)?.userId).toBe("u2");
    expect(parseSessionCookie(unpaddedJwt)?.userId).toBe("u22");
    expect(parseSessionCookie(expiredJwt)).toBeNull();
    expect(parseSessionCookie("a.!!!.c")).toBeNull();

    // Act & Assert: getAuthContext & requireAuthContext
    cookieGetMock.mockReturnValueOnce(undefined);
    expect(await getAuthContext()).toBeNull();

    cookieGetMock.mockReturnValueOnce({ value: validJson });
    const reqOk = await requireAuthContext();
    expect(reqOk.isSuccess).toBe(true);

    cookieGetMock.mockReturnValueOnce(undefined);
    const reqFail = await requireAuthContext();
    expect(reqFail.isFailure).toBe(true);
    expect(reqFail.getError().statusCode).toBe(401);

    cookieGetMock.mockImplementationOnce(() => {
      throw new Error("headers unavailable");
    });
    expect(await getAuthContext()).toBeNull();
  });

  it("evaluates rbacConfig, fieldGuard array permissions, and policyEngine customCheck", async () => {
    // Arrange & Act & Assert
    expect(getRolePermissions(undefined)).toEqual([]);
    expect(getRolePermissions("UNKNOWN_ROLE")).toEqual([]);
    expect(hasRolePermission("OWNER", Permissions.JOURNALS_APPROVE)).toBe(true);

    expect(
      canAccess("TREASURER", [
        Permissions.JOURNALS_APPROVE,
        Permissions.JOURNALS_CREATE,
      ]),
    ).toBe(true);
    expect(
      canAccess("AUDITOR", [
        Permissions.JOURNALS_APPROVE,
        Permissions.JOURNALS_CREATE,
      ]),
    ).toBe(false);

    const customDenied = await evaluatePolicy(
      { userId: "u1", tenantId: "t1", role: "OWNER" },
      [Permissions.JOURNALS_READ],
      { customCheck: () => false },
    );
    expect(customDenied.isFailure).toBe(true);
    expect(customDenied.getError().statusCode).toBe(403);

    const customAllowed = await evaluatePolicy(
      { userId: "u1", tenantId: "t1", role: "OWNER" },
      undefined,
      { customCheck: async () => true },
    );
    expect(customAllowed.isSuccess).toBe(true);
  });

  it("enforces tenant isolation via scopeGuard for positive and negative cases", () => {
    // Arrange & Act & Assert
    expect(enforceTenantScope(null).getError().statusCode).toBe(401);
    expect(
      enforceTenantScope(
        { userId: "sa", role: "SUPER_ADMIN" },
        "t-any",
      ).getValue(),
    ).toBe("t-any");
    expect(
      enforceTenantScope({ userId: "u1", role: "OWNER" }).getError().code,
    ).toBe("ERR_TENANT_CONTEXT_MISSING");
    expect(
      enforceTenantScope(
        { userId: "u1", tenantId: "t1", role: "OWNER" },
        "t2",
      ).getError().code,
    ).toBe("ERR_TENANT_SCOPE_VIOLATION");
    expect(
      enforceTenantScope(
        { userId: "u1", tenantId: "t1", role: "OWNER" },
        "t1",
      ).getValue(),
    ).toBe("t1");
  });

  it("logs security audits and handles DB persistence success and failure gracefully", async () => {
    // Arrange
    const infoSpy = vi.spyOn(serverLog, "info").mockImplementation(() => {});
    const warnSpy = vi.spyOn(serverLog, "warn").mockImplementation(() => {});
    const createSpy = vi
      .spyOn(prisma.bffAuditLog, "create")
      .mockResolvedValueOnce({} as never)
      .mockRejectedValueOnce(new Error("DB offline"));

    // Act
    await logSecurityAudit({ action: "LOGIN", resource: "auth" });
    await logSecurityAudit({
      action: "APPROVE",
      resource: "journal",
      tenantId: "t1",
      actorId: "u1",
      metadata: { amount: 500000 },
      persist: true,
    });
    await logSecurityAudit({
      action: "REVERSE",
      resource: "journal",
      persist: true,
    });

    // Assert
    expect(infoSpy).toHaveBeenCalledTimes(3);
    expect(createSpy).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("filters sidebar menu dynamically by role and hasMosque flag", () => {
    // Arrange & Act
    const ownerWithMosque = getSidebarMenu("OWNER", true);
    const ownerWithoutMosque = getSidebarMenu("OWNER", false);
    const jamaahMenu = getSidebarMenu("JAMAAH", true);

    // Assert
    expect(ownerWithMosque.some((g) => g.key === "finance")).toBe(true);
    expect(ownerWithoutMosque.some((g) => g.key === "finance")).toBe(false);
    expect(jamaahMenu.some((g) => g.key === "finance")).toBe(false);

    // Nested children filtering
    const nested = filterSidebarItems(
      [
        {
          key: "parent-ok",
          label: "Parent OK",
          children: [
            {
              key: "child-ok",
              label: "Child OK",
              permission: Permissions.DASHBOARD_VIEW,
            },
            {
              key: "child-hidden",
              label: "Child Hidden",
              permission: Permissions.PERIODS_CLOSE,
            },
          ],
        },
        {
          key: "parent-empty",
          label: "Parent Empty",
          children: [
            {
              key: "only-owner",
              label: "Only Owner",
              permission: Permissions.PERIODS_CLOSE,
            },
          ],
        },
      ],
      "STAFF",
    );
    expect(nested).toHaveLength(1);
    expect(nested[0]?.children).toHaveLength(1);
  });
});
