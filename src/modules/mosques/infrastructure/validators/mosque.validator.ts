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

export const requestSubscriptionUpgradeSchema = z.object({
  targetPlan: z.enum(["PRO", "ENTERPRISE"], {
    error: "Target paket langganan harus PRO atau ENTERPRISE",
  }),
  notes: z.string().trim().max(300, "Catatan maksimal 300 karakter").optional(),
});

export const reviewSubscriptionUpgradeSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"], {
    error: "Aksi review harus APPROVE atau REJECT",
  }),
  reason: z.string().trim().max(300, "Alasan maksimal 300 karakter").optional(),
});

export const updateTenantSubscriptionSchema = z.object({
  planCode: z.enum(["FREE", "PRO", "ENTERPRISE"], {
    error: "Paket harus FREE, PRO, atau ENTERPRISE",
  }),
  subscriptionStatus: z.enum(["ACTIVE", "TRIAL", "PAST_DUE", "CANCELED"], {
    error: "Status langganan harus ACTIVE, TRIAL, PAST_DUE, atau CANCELED",
  }),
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
