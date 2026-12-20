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
