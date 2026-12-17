import { z } from "zod";

export const accountTypeSchema = z.enum([
  "ASSET",
  "LIABILITY",
  "NET_ASSET",
  "REVENUE",
  "EXPENSE",
]);

export const normalBalanceSchema = z.enum(["DEBIT", "CREDIT"]);

export const createAccountSchema = z.object({
  fundId: z.string().uuid("ID dana tidak valid"),
  parentId: z.string().uuid("ID akun induk tidak valid").nullable().optional(),
  code: z
    .string()
    .trim()
    .min(2, "Kode akun minimal 2 karakter")
    .max(32, "Kode akun maksimal 32 karakter"),
  name: z
    .string()
    .trim()
    .min(2, "Nama akun minimal 2 karakter")
    .max(150, "Nama akun maksimal 150 karakter"),
  accountType: accountTypeSchema,
  normalBalance: normalBalanceSchema,
});
