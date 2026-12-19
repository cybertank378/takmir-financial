import { z } from "zod";

export const uploadBankStatementSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "Nama file mutasi bank wajib diisi")
    .max(255, "Nama file maksimal 255 karakter"),
  csvContent: z
    .string()
    .min(1, "Isi file CSV mutasi bank tidak boleh kosong")
    .max(5 * 1024 * 1024, "Ukuran file CSV maksimal 5MB"),
  bankAccountId: z.string().uuid("ID akun bank tidak valid").optional(),
});

export const matchBankTransactionSchema = z.object({
  journalId: z.string().uuid("ID jurnal harus berupa UUID valid"),
  markAsReconciled: z.boolean().optional(),
});
