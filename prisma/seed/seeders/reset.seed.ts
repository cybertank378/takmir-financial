import type { PrismaClient } from "@prisma/client";
import type { SeedSummaryEntry } from "../lib/logger";

export async function seedReset(
  prisma: Pick<PrismaClient, "mosqueDirectory" | "coaReference" | "region">,
  forceReset = process.env.SEED_RESET === "true",
): Promise<SeedSummaryEntry> {
  if (!forceReset || process.env.NODE_ENV === "production") {
    return {
      entity: "Reset",
      processed: 0,
      status: "SKIPPED",
      message: "SEED_RESET tidak aktif atau berjalan di production",
    };
  }

  await prisma.mosqueDirectory.deleteMany();
  await prisma.coaReference.deleteMany();
  await prisma.region.deleteMany();

  return {
    entity: "Reset",
    processed: 3,
    status: "SUCCESS",
    message: "Seluruh tabel master data dibersihkan",
  };
}
