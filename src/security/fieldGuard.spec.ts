import { describe, expect, it } from "vitest";
import {
  canAccess,
  filterSensitiveFields,
  omitFieldsForRoles,
} from "./fieldGuard";
import { Permissions } from "./Permissions";

describe("fieldGuard", () => {
  it("checks role permissions via canAccess", () => {
    expect(canAccess("OWNER", Permissions.PERIODS_CLOSE)).toBe(true);
    expect(canAccess("STAFF", Permissions.PERIODS_CLOSE)).toBe(false);
    expect(canAccess("STAFF", undefined)).toBe(true);
    expect(canAccess(undefined, Permissions.DASHBOARD_VIEW)).toBe(false);
  });

  it("always strips default restricted fields and enforces role allowlist", () => {
    const record = {
      id: "u1",
      name: "Ahmad",
      email: "ahmad@masjid.id",
      bankAccountNumber: "1234567890",
      passwordHash: "hashed-secret",
      refreshToken: "rt-secret",
    };

    const staffView = filterSensitiveFields(record, "STAFF", {
      STAFF: ["id", "name"],
    });

    expect(staffView).toEqual({
      id: "u1",
      name: "Ahmad",
    });

    const ownerView = filterSensitiveFields(record, "OWNER");
    expect(ownerView).not.toHaveProperty("passwordHash");
    expect(ownerView).not.toHaveProperty("refreshToken");
    expect(ownerView).toHaveProperty("bankAccountNumber", "1234567890");
  });

  it("omits specific fields per role via omitFieldsForRoles", () => {
    const payload = {
      id: "m1",
      name: "Masjid Al-Ikhlas",
      internalAuditNote: "Perlu cek kwitansi",
      passwordHash: "secret",
    };

    const staffResult = omitFieldsForRoles(payload, "STAFF", {
      STAFF: ["internalAuditNote"],
    });

    expect(staffResult).toEqual({
      id: "m1",
      name: "Masjid Al-Ikhlas",
    });
  });
});
