import { z } from "zod";

export const TENANT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const EMAIL_OR_USERNAME_REGEX = /^([^\s@]+@[^\s@]+\.[^\s@]+|[a-zA-Z0-9._-]+)$/;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Email atau username minimal 3 karakter")
    .max(255, "Email atau username maksimal 255 karakter")
    .regex(EMAIL_OR_USERNAME_REGEX, "Format email atau username tidak valid"),
  password: z
    .string()
    .min(6, "Password minimal 6 karakter")
    .max(128, "Password maksimal 128 karakter"),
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
  token: z.string().trim().min(1, "Token verifikasi wajib diisi"),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(255, "Email maksimal 255 karakter"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Token reset password wajib diisi"),
  newPassword: z
    .string()
    .min(8, "Password baru minimal 8 karakter")
    .max(128, "Password baru maksimal 128 karakter"),
});
