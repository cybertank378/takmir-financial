// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { writeSeedLog } from "../../prisma/seed/lib/logger";
import { parseCsvContent, readCsvFile } from "../../prisma/seed/lib/readCsv";
import { seedCoaReferences } from "../../prisma/seed/seeders/coaReferences.seed";
import { seedMosqueDirectories } from "../../prisma/seed/seeders/mosqueDirectories.seed";
import { seedRegions } from "../../prisma/seed/seeders/regions.seed";
import { seedReset } from "../../prisma/seed/seeders/reset.seed";

describe("Prisma Master Data Seeder & readCsv (Triple-A)", () => {
  describe("readCsv & parseCsvContent", () => {
    it("parses CSV with UTF-8 BOM, blank lines, and quoted commas accurately (positive)", async () => {
      // Arrange
      const tempDir = await mkdtemp(path.join(os.tmpdir(), "takmir-csv-"));
      const csvFile = path.join(tempDir, "sample.csv");
      const rawCsv =
        '\uFEFFcode,name,level,parentCode\r\n36,"Banten, ""ID""",PROVINCE,\r\n\r\n36.71,Kota Tangerang,REGENCY,36\r\n';
      await writeFile(csvFile, rawCsv, "utf8");

      try {
        // Act
        const rows = await readCsvFile(csvFile);

        // Assert
        expect(rows).toHaveLength(2);
        expect(rows[0]).toEqual({
          code: "36",
          name: 'Banten, "ID"',
          level: "PROVINCE",
          parentCode: "",
        });
        expect(rows[1]?.parentCode).toBe("36");
      } finally {
        await rm(tempDir, { recursive: true, force: true });
      }
    });

    it("rejects empty CSV, empty header, unclosed quotes, and mismatched column counts (negative)", () => {
      // Arrange & Act & Assert
      expect(() => parseCsvContent("   \r\n  ")).toThrow(/kosong/);
      expect(() => parseCsvContent("code,,level\n36,Banten,PROVINCE")).toThrow(
        /Header CSV tidak valid/,
      );
      expect(() => parseCsvContent('code,name\n36,"Unclosed quote')).toThrow(
        /tanda kutip tidak ditutup/,
      );
      expect(() => parseCsvContent("code,name,level\n36,OnlyTwoCols")).toThrow(
        /jumlah kolom/,
      );
    });
  });

  describe("Idempotent Seeders & Seed Logger", () => {
    it("runs regions, COA, and mosque directory seeders twice idempotently via upsert (positive)", async () => {
      // Arrange
      const regionStore = new Map<string, { id: string; code: string }>();
      const coaStore = new Map<string, string>();
      const mosqueStore = new Map<string, string>();

      const mockPrisma = {
        region: {
          upsert: vi.fn(async ({ where }: { where: { code: string } }) => {
            const existing = regionStore.get(where.code);
            if (existing) return existing;
            const created = { id: `reg-${where.code}`, code: where.code };
            regionStore.set(where.code, created);
            return created;
          }),
          deleteMany: vi.fn(async () => ({ count: 0 })),
        },
        coaReference: {
          upsert: vi.fn(async ({ where }: { where: { code: string } }) => {
            coaStore.set(where.code, where.code);
            return { id: `coa-${where.code}` };
          }),
          deleteMany: vi.fn(async () => ({ count: 0 })),
        },
        mosqueDirectory: {
          upsert: vi.fn(async ({ where }: { where: { slug: string } }) => {
            mosqueStore.set(where.slug, where.slug);
            return { id: `msq-${where.slug}` };
          }),
          deleteMany: vi.fn(async () => ({ count: 0 })),
        },
      };

      // Act: Run twice to prove 100% idempotency (no duplicate records)
      const r1 = await seedRegions(mockPrisma as never);
      const r2 = await seedRegions(mockPrisma as never);
      const c1 = await seedCoaReferences(mockPrisma as never);
      const c2 = await seedCoaReferences(mockPrisma as never);
      const m1 = await seedMosqueDirectories(mockPrisma as never);
      const m2 = await seedMosqueDirectories(mockPrisma as never);

      // Reset skipped by default, executed when forceReset=true
      const resetSkipped = await seedReset(mockPrisma as never, false);
      const resetDone = await seedReset(mockPrisma as never, true);

      // Write seed log to temp file
      const tempDir = await mkdtemp(path.join(os.tmpdir(), "takmir-log-"));
      const logPath = path.join(tempDir, "seed-result.log");
      try {
        await writeSeedLog([r1, c1, m1, resetSkipped], logPath);
        const written = await readFile(logPath, "utf8");

        // Assert
        expect(r1.status).toBe("SUCCESS");
        expect(r2.processed).toBe(r1.processed);
        expect(regionStore.size).toBe(r1.processed);

        expect(c1.status).toBe("SUCCESS");
        expect(c2.processed).toBe(c1.processed);
        expect(coaStore.size).toBe(c1.processed);

        expect(m1.status).toBe("SUCCESS");
        expect(m2.processed).toBe(m1.processed);
        expect(mosqueStore.size).toBe(m1.processed);

        expect(resetSkipped.status).toBe("SKIPPED");
        expect(resetDone.status).toBe("SUCCESS");
        expect(written).toContain("[SUCCESS] Region:");
        expect(written).toContain("[SUCCESS] CoaReference:");
        expect(written).toContain("[SUCCESS] MosqueDirectory:");
      } finally {
        await rm(tempDir, { recursive: true, force: true });
      }
    });
  });
});
