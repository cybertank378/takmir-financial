import type { PrismaClient } from "@prisma/client";
import { COA_REFERENCE_DATA } from "../data/coa-references";
import type { SeedSummaryEntry } from "../lib/logger";

export async function seedCoaReferences(
  prisma: Pick<PrismaClient, "coaReference">,
): Promise<SeedSummaryEntry> {
  let processed = 0;

  for (const item of COA_REFERENCE_DATA) {
    await prisma.coaReference.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        accountType: item.accountType,
        normalBalance: item.normalBalance,
        restrictionType: item.restrictionType,
        isSystem: true,
        deletedAt: null,
      },
      create: {
        code: item.code,
        name: item.name,
        accountType: item.accountType,
        normalBalance: item.normalBalance,
        restrictionType: item.restrictionType,
        isSystem: true,
      },
    });
    processed += 1;
  }

  return {
    entity: "CoaReference",
    processed,
    status: "SUCCESS",
  };
}
