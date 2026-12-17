import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  loginSchema,
  registerTenantSchema,
  resetPasswordSchema,
} from "./auth.validator";

describe("auth.validator", () => {
  it("validates login payload", () => {
    expect(
      loginSchema.safeParse({
        email: "bendahara@masjid.id",
        password: "password123",
      }).success,
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "123",
      }).success,
    ).toBe(false);
  });

  it("enforces lowercase alphanumeric + hyphen for tenantSlug on registerTenantSchema", () => {
    const valid = registerTenantSchema.safeParse({
      mosqueName: "Masjid Al-Ikhlas",
      tenantSlug: "masjid-al-ikhlas-01",
      fullName: "H. Ahmad",
      email: "ahmad@masjid.id",
      password: "password123",
    });
    expect(valid.success).toBe(true);

    for (const badSlug of [
      "Masjid-Al-Ikhlas",
      "-al-ikhlas",
      "al-ikhlas-",
      "al_ikhlas",
      "al--ikhlas",
    ]) {
      const invalid = registerTenantSchema.safeParse({
        mosqueName: "Masjid Al-Ikhlas",
        tenantSlug: badSlug,
        fullName: "H. Ahmad",
        email: "ahmad@masjid.id",
        password: "password123",
      });
      expect(invalid.success).toBe(false);
    }
  });

  it("validates forgotPassword and resetPassword schemas", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "user@masjid.id" }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        token: "reset-tok",
        newPassword: "newpassword123",
      }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        token: "",
        newPassword: "short",
      }).success,
    ).toBe(false);
  });
});
