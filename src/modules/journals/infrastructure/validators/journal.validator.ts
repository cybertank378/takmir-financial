import { z } from "zod";

export const journalTransactionTypeSchema = z.enum([
  "INCOME",
  "EXPENSE",
  "TRANSFER",
]);

export const journalLineInputSchema = z.object({
  accountId: z.string().uuid("ID akun tidak valid"),
  fundId: z.string().uuid("ID dana tidak valid"),
  debit: z
    .number()
    .int("Nominal debit harus berupa bilangan bulat Rupiah")
    .min(0, "Nominal debit tidak boleh negatif"),
  credit: z
    .number()
    .int("Nominal kredit harus berupa bilangan bulat Rupiah")
    .min(0, "Nominal kredit tidak boleh negatif"),
  memo: z.string().trim().max(255).nullable().optional(),
});

export const createJournalSchema = z
  .object({
    transactionDate: z
      .string()
      .trim()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Format tanggal transaksi tidak valid",
      }),
    description: z
      .string()
      .trim()
      .min(3, "Keterangan transaksi minimal 3 karakter")
      .max(500, "Keterangan transaksi maksimal 500 karakter"),
    transactionType: journalTransactionTypeSchema,
    status: z.enum(["DRAFT", "POSTED"]).optional(),
    receiptDocumentId: z.string().uuid().nullable().optional(),
    amount: z
      .number()
      .int("Nominal harus berupa bilangan bulat Rupiah")
      .positive("Nominal harus lebih dari Rp 0")
      .optional(),
    fundId: z.string().uuid("ID dana tidak valid").optional(),
    targetFundId: z.string().uuid("ID dana tujuan tidak valid").optional(),
    cashAccountId: z.string().uuid("ID akun kas/bank tidak valid").optional(),
    counterAccountId: z.string().uuid("ID akun lawan tidak valid").optional(),
    lines: z.array(journalLineInputSchema).min(2).optional(),
  })
  .refine(
    (data) =>
      Boolean(data.lines && data.lines.length >= 2) ||
      Boolean(
        data.amount &&
          data.fundId &&
          data.cashAccountId &&
          data.counterAccountId,
      ),
    {
      message:
        "Sertakan minimal 2 baris lines atau lengkapi amount, fundId, cashAccountId, dan counterAccountId",
      path: ["amount"],
    },
  );

export const reverseJournalSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Alasan reversal minimal 3 karakter")
    .max(500, "Alasan reversal maksimal 500 karakter"),
});

export const rejectJournalSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Alasan penolakan minimal 5 karakter")
    .max(300, "Alasan penolakan maksimal 300 karakter"),
});

export const closeFiscalPeriodSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  month: z.number().int().min(1).max(12),
  notes: z.string().trim().max(500).optional(),
});
