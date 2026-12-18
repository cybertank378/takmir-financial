import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import type { SeedSummaryEntry } from "../lib/logger";
import { readCsvFile } from "../lib/readCsv";

export async function seedRegions(
  prisma: Pick<PrismaClient, "region">,
  csvPath = path.resolve(
    process.cwd(),
    "prisma",
    "seed",
    "data",
    "regions.csv",
  ),
): Promise<SeedSummaryEntry> {
  const rows = await readCsvFile(csvPath);
  const codeToId = new Map<string, string>();
  let processed = 0;

  for (const row of rows) {
    const code = row.code?.trim();
    const name = row.name?.trim();
    const level = row.level?.trim();
    const parentCode = row.parentCode?.trim() || "";

    if (!code || !name || !level) {
      continue;
    }

    const parentId = parentCode ? (codeToId.get(parentCode) ?? null) : null;

    const upserted = await prisma.region.upsert({
      where: { code },
      update: {
        name,
        level,
        parentId,
        deletedAt: null,
      },
      create: {
        code,
        name,
        level,
        parentId,
      },
    });

    codeToId.set(code, upserted.id);
    processed += 1;
  }

  return {
    entity: "Region",
    processed,
    status: "SUCCESS",
  };
}
