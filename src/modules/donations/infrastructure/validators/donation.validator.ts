import { z } from "zod";
import { MIN_DONATION_AMOUNT } from "@/modules/donations/application/usecases/CreateDonationCheckoutUseCase";

export const campaignStatusSchema = z.enum(["ACTIVE", "PAUSED", "COMPLETED"]);

export const donationPaymentMethodSchema = z.enum(["QRIS", "VIRTUAL_ACCOUNT"]);

export const createCampaignSchema = z.object({
  fundId: z.string().uuid("ID pos dana tidak valid"),
  title: z
    .string()
    .trim()
    .min(3, "Judul kampanye minimal 3 karakter")
    .max(200, "Judul kampanye maksimal 200 karakter"),
  slug: z
    .string()
    .trim()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)",
    )
    .optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  targetAmount: z
    .number()
    .int("Target dana wajib bilangan bulat Rupiah")
    .positive("Target dana harus lebih dari Rp 0"),
  startDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Format tanggal mulai tidak valid",
    }),
  endDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Format tanggal berakhir tidak valid",
    })
    .nullable()
    .optional(),
  qrisPayload: z.string().trim().max(2048).nullable().optional(),
});

export const updateCampaignStatusSchema = z.object({
  status: campaignStatusSchema,
});

export const createDonationCheckoutSchema = z.object({
  campaignId: z.string().uuid("ID kampanye tidak valid"),
  donorName: z
    .string()
    .trim()
    .min(2, "Nama donatur minimal 2 karakter")
    .max(120, "Nama donatur maksimal 120 karakter"),
  isAnonymous: z.boolean().optional().default(false),
  amount: z
    .number()
    .int("Nominal donasi wajib bilangan bulat Rupiah")
    .min(
      MIN_DONATION_AMOUNT,
      `Nominal donasi minimal Rp ${new Intl.NumberFormat("id-ID").format(MIN_DONATION_AMOUNT)}`,
    ),
  paymentMethod: donationPaymentMethodSchema,
  donorEmail: z.string().trim().email("Format email tidak valid").optional(),
  donorPhone: z.string().trim().min(8).max(20).optional(),
});

export const pledgeFrequencySchema = z.enum(["WEEKLY", "MONTHLY", "YEARLY"]);
export const pledgeStatusSchema = z.enum(["ACTIVE", "PAUSED", "COMPLETED"]);

export const createPledgeSchema = z.object({
  campaignId: z.string().uuid("ID kampanye tidak valid"),
  donorName: z
    .string()
    .trim()
    .min(2, "Nama donatur minimal 2 karakter")
    .max(120, "Nama donatur maksimal 120 karakter"),
  donorContact: z.string().trim().max(120).nullable().optional(),
  amount: z
    .number()
    .int("Nominal ikrar wajib bilangan bulat Rupiah")
    .positive("Nominal ikrar harus lebih dari Rp 0"),
  frequency: pledgeFrequencySchema,
  nextDueDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Format tanggal jatuh tempo tidak valid",
    }),
});
