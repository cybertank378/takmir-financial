import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  loginSchema,
  verifyEmailSchema,
} from "./auth.validator";

describe("auth.validator (Triple-A)", () => {
  it("memvalidasi loginSchema menggunakan email maupun username identifier (positif & negatif)", () => {
    // Positif: email alias & username identifier
    const emailRes = loginSchema.safeParse({
      email: "bendahara@masjid.id",
      password: "password123",
    });
    expect(emailRes.success).toBe(true);
    if (emailRes.success) {
      expect(emailRes.data.identifier).toBe("bendahara@masjid.id");
    }

    const userRes = loginSchema.safeParse({
      identifier: "superadmin",
      password: "password123",
    });
    expect(userRes.success).toBe(true);

    // Negatif: password pendek / identifier kosong
    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "123",
      }).success,
    ).toBe(false);
    expect(
      loginSchema.safeParse({
        password: "password123",
      }).success,
    ).toBe(false);
  });

  it("memvalidasi OTP 6 digit pada verifyEmailSchema serta kesesuaian confirmPassword pada changePasswordSchema", () => {
    // verifyEmailSchema
    expect(
      verifyEmailSchema.safeParse({ email: "user@masjid.id", otp: "123456" })
        .success,
    ).toBe(true);
    expect(
      verifyEmailSchema.safeParse({ email: "user@masjid.id", otp: "12345" })
        .success,
    ).toBe(false);
    expect(
      verifyEmailSchema.safeParse({ email: "user@masjid.id", otp: "abcdef" })
        .success,
    ).toBe(false);

    // changePasswordSchema
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "oldpassword",
        newPassword: "newpassword123",
        confirmPassword: "newpassword123",
      }).success,
    ).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "oldpassword",
        newPassword: "newpassword123",
        confirmPassword: "differentpassword",
      }).success,
    ).toBe(false);
  });
});
