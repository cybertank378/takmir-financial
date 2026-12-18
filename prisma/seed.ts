import { prisma } from "../src/libs/prisma";
import { type SeedSummaryEntry, writeSeedLog } from "./seed/lib/logger";
import { seedCoaReferences } from "./seed/seeders/coaReferences.seed";
import { seedMosqueDirectories } from "./seed/seeders/mosqueDirectories.seed";
import { seedRegions } from "./seed/seeders/regions.seed";
import { seedReset } from "./seed/seeders/reset.seed";

async function main() {
  const summary: SeedSummaryEntry[] = [];

  summary.push(await seedReset(prisma));
  summary.push(await seedRegions(prisma));
  summary.push(await seedCoaReferences(prisma));
  summary.push(await seedMosqueDirectories(prisma));

  const logOutput = await writeSeedLog(summary);
  console.info(logOutput);
}

main()
  .catch((error) => {
    console.error("Seeder gagal dijalankan:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
