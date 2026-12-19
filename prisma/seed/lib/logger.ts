import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface SeedSummaryEntry {
  readonly entity: string;
  readonly processed: number;
  readonly status: "SUCCESS" | "SKIPPED" | "FAILED";
  readonly message?: string;
}

export async function writeSeedLog(
  entries: readonly SeedSummaryEntry[],
  logFilePath = path.resolve(
    process.cwd(),
    "prisma",
    "seed",
    "logs",
    "seed-result.log",
  ),
): Promise<string> {
  const timestamp = new Date().toISOString();
  const lines = [
    `=== TakmirAmanah Prisma Seeder Run (${timestamp}) ===`,
    ...entries.map(
      (entry) =>
        `[${entry.status}] ${entry.entity}: ${entry.processed} records${entry.message ? ` — ${entry.message}` : ""}`,
    ),
    "",
  ];

  const output = lines.join("\n");
  await mkdir(path.dirname(logFilePath), { recursive: true });
  await writeFile(logFilePath, output, "utf8");
  return output;
}
