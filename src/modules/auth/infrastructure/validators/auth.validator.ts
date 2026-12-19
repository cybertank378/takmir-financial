import { z } from "zod";
import { DEMO_PERSONA_KEYS } from "@/modules/auth/domain/dto/AuthRequestDTO";

export const TENANT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EMAIL_OR_USERNAME_REGEX = /^([^\s@]+@[^\s@]+\.[^\s@]+|[a-zA-Z0-9._-]+)$/;
const OTP_6_DIGIT_REGEX = /^\d{6}$/;

const identifierFieldSchema = z
  .string()
  .trim()
  .min(3, "Email atau username minimal 3 karakter")
  .max(255, "Email atau username maksimal 255 karakter")
  .regex(EMAIL_OR_USERNAME_REGEX, "Format email atau username tidak valid");

export const loginSchema = z
  .object({
    identifier: identifierFieldSchema.optional(),
    email: identifierFieldSchema.optional(),
    password: z
      .string()
      .min(6, "Password minimal 6 karakter")
      .max(128, "Password maksimal 128 karakter"),
  })
  .refine((data) => Boolean(data.identifier || data.email), {
    message: "Email atau username wajib diisi",
    path: ["identifier"],
  })
  .transform((data) => {
    const resolved = (data.identifier ?? data.email ?? "").trim();
    return {
      identifier: resolved,
      email: resolved,
      password: data.password,
    };
  });

export const registerTenantSchema = z.object({
  mosqueName: z
    .string()
    .trim()
    .min(3, "Nama masjid minimal 3 karakter")
    .max(150, "Nama masjid maksimal 150 karakter"),
  tenantSlug: z
    .string()
    .trim()
    .min(3, "Subdomain masjid minimal 3 karakter")
    .max(63, "Subdomain masjid maksimal 63 karakter")
    .regex(
      TENANT_SLUG_REGEX,
      "Subdomain hanya boleh huruf kecil, angka, dan tanda hubung (-)",
    ),
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(120, "Nama lengkap maksimal 120 karakter"),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(255, "Email maksimal 255 karakter"),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(128, "Password maksimal 128 karakter"),
  phone: z
    .string()
    .trim()
    .min(8, "Nomor telepon minimal 8 digit")
    .max(20, "Nomor telepon maksimal 20 digit")
    .optional()
    .or(z.literal("")),
});

export const verifyEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(255, "Email maksimal 255 karakter"),
  otp: z
    .string()
    .trim()
    .regex(OTP_6_DIGIT_REGEX, "Kode OTP wajib berupa 6 digit angka"),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(255, "Email maksimal 255 karakter"),
});

export const resetPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Format email tidak valid")
      .max(255, "Email maksimal 255 karakter"),
    otp: z
      .string()
      .trim()
      .regex(OTP_6_DIGIT_REGEX, "Kode OTP wajib berupa 6 digit angka"),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .max(128, "Password baru maksimal 128 karakter"),
    confirmPassword: z
      .string()
      .min(8, "Konfirmasi password minimal 8 karakter")
      .max(128, "Konfirmasi password maksimal 128 karakter"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok dengan password baru",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(6, "Password saat ini minimal 6 karakter")
      .max(128, "Password saat ini maksimal 128 karakter"),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .max(128, "Password baru maksimal 128 karakter"),
    confirmPassword: z
      .string()
      .min(8, "Konfirmasi password minimal 8 karakter")
      .max(128, "Konfirmasi password maksimal 128 karakter"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak cocok dengan password baru",
    path: ["confirmPassword"],
  });

export const demoLoginSchema = z.object({
  persona: z.enum(DEMO_PERSONA_KEYS, {
    error: "Persona demo tidak valid",
  }),
});
