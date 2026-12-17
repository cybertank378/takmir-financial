import { z } from "zod";

export const tenantMemberRoleSchema = z.enum([
  "OWNER",
  "TREASURER",
  "AUDITOR",
  "STAFF",
]);

export const inviteUserSchema = z.object({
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
  phone: z
    .string()
    .trim()
    .min(8, "Nomor telepon minimal 8 digit")
    .max(20, "Nomor telepon maksimal 20 digit")
    .optional()
    .or(z.literal("")),
  role: tenantMemberRoleSchema,
});

export const updateUserRoleSchema = z.object({
  role: tenantMemberRoleSchema,
  isActive: z.boolean().optional(),
});
