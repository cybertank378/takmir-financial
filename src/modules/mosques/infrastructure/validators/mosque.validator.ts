import { z } from "zod";

export const updateMosqueStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED", "PENDING", "INACTIVE"]),
  reason: z.string().trim().max(500).optional(),
});

export const setCustomDomainSchema = z.object({
  customDomain: z
    .string()
    .trim()
    .min(4, "Custom domain minimal 4 karakter")
    .max(253, "Custom domain maksimal 253 karakter"),
});

export const updateMosqueProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama masjid minimal 3 karakter")
    .max(150, "Nama masjid maksimal 150 karakter")
    .optional(),
  customDomain: z
    .string()
    .trim()
    .max(255, "Domain kustom maksimal 255 karakter")
    .nullable()
    .optional(),
  address: z
    .string()
    .trim()
    .max(500, "Alamat maksimal 500 karakter")
    .nullable()
    .optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  approvalThreshold: z
    .number()
    .int("Batas approval harus berupa angka bulat Rupiah")
    .min(0, "Batas approval minimal Rp 0")
    .optional(),
  publicTransparencyEnabled: z.boolean().optional(),
  version: z.number().int().positive().optional(),
});
