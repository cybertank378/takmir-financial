import { z } from "zod";

export const fundRestrictionTypeSchema = z.enum(["UNRESTRICTED", "RESTRICTED"]);

export const createFundSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Kode pos dana minimal 2 karakter")
    .max(30, "Kode pos dana maksimal 30 karakter")
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Kode pos dana hanya boleh huruf, angka, garis bawah, atau tanda hubung",
    ),
  name: z
    .string()
    .trim()
    .min(3, "Nama pos dana minimal 3 karakter")
    .max(120, "Nama pos dana maksimal 120 karakter"),
  restrictionType: fundRestrictionTypeSchema,
});

export const updateFundSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama pos dana minimal 3 karakter")
    .max(120, "Nama pos dana maksimal 120 karakter")
    .optional(),
  restrictionType: fundRestrictionTypeSchema.optional(),
  isActive: z.boolean().optional(),
});
