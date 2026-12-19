import type { PrismaClient } from "@prisma/client";
import { MOSQUE_DIRECTORY_DATA } from "../data/mosque-directories";
import type { SeedSummaryEntry } from "../lib/logger";

export async function seedMosqueDirectories(
  prisma: Pick<PrismaClient, "mosqueDirectory">,
): Promise<SeedSummaryEntry> {
  let processed = 0;

  for (const item of MOSQUE_DIRECTORY_DATA) {
    await prisma.mosqueDirectory.upsert({
      where: { slug: item.slug },
      update: {
        tenantId: item.tenantId,
        name: item.name,
        address: item.address,
        regionCode: item.regionCode,
        isPublic: item.isPublic,
        deletedAt: null,
      },
      create: {
        tenantId: item.tenantId,
        slug: item.slug,
        name: item.name,
        address: item.address,
        regionCode: item.regionCode,
        isPublic: item.isPublic,
      },
    });
    processed += 1;
  }

  return {
    entity: "MosqueDirectory",
    processed,
    status: "SUCCESS",
  };
}
