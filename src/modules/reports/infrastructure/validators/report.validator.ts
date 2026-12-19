import { z } from "zod";

const isoDateString = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Format tanggal tidak valid (gunakan YYYY-MM-DD)",
  });

const baseReportPeriodShape = {
  startDate: isoDateString,
  endDate: isoDateString,
  fundId: z.string().uuid("ID pos dana tidak valid").optional(),
};

export const reportPeriodQuerySchema = z
  .object(baseReportPeriodShape)
  .refine((data) => Date.parse(data.endDate) >= Date.parse(data.startDate), {
    message: "Tanggal akhir tidak boleh lebih kecil dari tanggal mulai",
    path: ["endDate"],
  });

export const reportExportQuerySchema = z
  .object({
    ...baseReportPeriodShape,
    type: z.enum(["friday", "position", "activity"]).default("friday"),
    format: z.enum(["csv", "pdf"]).default("csv"),
  })
  .refine((data) => Date.parse(data.endDate) >= Date.parse(data.startDate), {
    message: "Tanggal akhir tidak boleh lebih kecil dari tanggal mulai",
    path: ["endDate"],
  });
