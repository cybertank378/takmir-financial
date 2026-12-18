import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { act, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { createElement, Fragment } from "react";
import { describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import { Result } from "@/core/base/Result";
import { ExportPublicCashCsvUseCase } from "@/modules/public-portal/application/usecases/ExportPublicCashCsvUseCase";
import { GetPublicDashboardUseCase } from "@/modules/public-portal/application/usecases/GetPublicDashboardUseCase";
import { PaginatePublicDirectoryUseCase } from "@/modules/public-portal/application/usecases/PaginatePublicDirectoryUseCase";
import type { IPublicPortalRepository } from "@/modules/public-portal/domain/interfaces/IPublicPortalRepository";
import { PublicPortalMapper } from "@/modules/public-portal/domain/mappers/PublicPortalMapper";
import { PublicPortalController } from "@/modules/public-portal/infrastructure/http/PublicPortalController";
import { proxy } from "@/proxy";
import { JournalFormView } from "@/sections/journals/molecules/JournalFormView";
import { OfflineIndicator } from "@/shared-ui/components/OfflineIndicator";

async function collectFiles(dir: string, ext: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectFiles(full, ext)));
    } else if (entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

describe("Blackbox Fase 4 — Portal Publik, Mode TV, PWA Offline, & Audit Arsitektur", () => {
  it("1. Portal Publik & Mode Layar TV 16:9: bebas login, zero PII leak, CSV diawali UTF-8 BOM", async () => {
    // Arrange
    const sanitizedDash = PublicPortalMapper.toDashboardDTO("al-ikhlas", {
      mosque_name: "Masjid Al-Ikhlas",
      mosque_slug: "al-ikhlas",
      total_unrestricted_balance: 15_000_000,
      total_restricted_balance: 5_000_000,
      funds: [
        {
          fund_code: "FND-01",
          fund_name: "Dana Operasional",
          restriction_type: "UNRESTRICTED",
          balance: 15_000_000,
        },
      ],
      ...({
        email: "rahasia@masjid.id",
        treasurerName: "Bendahara Rahasia",
        accessToken: "jwt-secret",
      } as Record<string, unknown>),
    });

    const repo: IPublicPortalRepository = {
      getPublicDashboard: async () => Result.ok(sanitizedDash),
      paginateDirectory: async () =>
        Result.ok({
          items: [
            {
              slug: "al-ikhlas",
              name: "Masjid Al-Ikhlas",
              address: "Tangerang",
              regionCode: "36.71",
            },
          ],
          pagination: {
            page: 1,
            limit: 12,
            total: 1,
            totalPages: 1,
            hasNext: false,
            hasPrev: false,
          },
        }),
    };
    const controller = new PublicPortalController({
      getPublicDashboardUseCase: new GetPublicDashboardUseCase(repo),
      paginatePublicDirectoryUseCase: new PaginatePublicDirectoryUseCase(repo),
      exportPublicCashCsvUseCase: new ExportPublicCashCsvUseCase(repo),
    });

    // Act 1: Proxy allows /public/[slug]/tv without session cookie
    const tvProxyRes = proxy(
      new NextRequest(
        "http://al-ikhlas.ltmnukotatangerang.com/public/al-ikhlas/tv",
      ),
    );

    // Act 2: Public dashboard & CSV export
    const dashRes = await controller.getDashboard(
      new Request("http://localhost/api/public/dashboard?slug=al-ikhlas"),
    );
    const dashJson = (await dashRes.json()) as {
      data: Record<string, unknown>;
    };

    const csvRes = await controller.exportCashCsv(
      new Request("http://localhost/api/public/export?slug=al-ikhlas"),
    );
    const csvBytes = new Uint8Array(await csvRes.arrayBuffer());

    // Assert
    expect(tvProxyRes.status).toBe(200);
    expect(dashRes.status).toBe(200);
    expect(dashJson.data.email).toBeUndefined();
    expect(dashJson.data.treasurerName).toBeUndefined();
    expect(dashJson.data.accessToken).toBeUndefined();
    expect(csvRes.status).toBe(200);
    expect(Array.from(csvBytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  });

  it("2. PWA & Keamanan Offline: manifest standalone, sw.js Network-Only finansial, submit nonaktif saat offline", async () => {
    // Arrange
    const m = manifest();
    const swContent = await readFile(
      path.resolve(process.cwd(), "public", "sw.js"),
      "utf8",
    );

    Object.defineProperty(window.navigator, "onLine", {
      value: false,
      configurable: true,
    });

    // Act
    render(
      createElement(
        Fragment,
        null,
        createElement(OfflineIndicator),
        createElement(JournalFormView, {
          funds: [],
          accounts: [],
          isSubmitting: false,
          onSubmit: vi.fn(async () => undefined),
        }),
      ),
    );

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    // Assert
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toBe("#059669");
    expect(swContent).toContain("/api/auth/");
    expect(swContent).toContain("/api/journals/");
    expect(swContent).toContain("/api/files/");
    expect(swContent).toContain("CLEAR_ALL_CACHES");
    expect(screen.getByText(/Anda sedang offline/i)).toBeTruthy();

    const submitBtn = screen.getByRole("button", {
      name: /Offline — Tidak Dapat Menyimpan/i,
    });
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);

    // Restore online
    Object.defineProperty(window.navigator, "onLine", {
      value: true,
      configurable: true,
    });
  });

  it("3. Audit Arsitektur: 0 elemen form/tabel HTML mentah di src/sections/* & 0 pelanggaran Hexagonal di domain/", async () => {
    // Arrange
    const sectionsDir = path.resolve(process.cwd(), "src", "sections");
    const modulesDir = path.resolve(process.cwd(), "src", "modules");
    const sectionFiles = await collectFiles(sectionsDir, ".tsx");

    // Act: Check raw HTML form/table tags in src/sections/*
    const rawHtmlViolations: string[] = [];
    for (const file of sectionFiles) {
      const content = await readFile(file, "utf8");
      if (/<(button|input|select|table)\b/.test(content)) {
        rawHtmlViolations.push(path.relative(process.cwd(), file));
      }
    }

    // Act: Check Hexagonal purity in src/modules/*/domain/*.ts (excluding *.spec.ts)
    const moduleEntries = await readdir(modulesDir, { withFileTypes: true });
    const domainViolations: string[] = [];
    for (const mod of moduleEntries) {
      if (!mod.isDirectory()) continue;
      const domainDir = path.join(modulesDir, mod.name, "domain");
      try {
        const domainFiles = (await collectFiles(domainDir, ".ts")).filter(
          (f) => !f.endsWith(".spec.ts"),
        );
        for (const file of domainFiles) {
          const content = await readFile(file, "utf8");
          if (
            /from\s+["'](react|next\/|@prisma\/client)/.test(content) ||
            /\bfetch\s*\(/.test(content)
          ) {
            domainViolations.push(path.relative(process.cwd(), file));
          }
        }
      } catch {
        // Module without domain dir
      }
    }

    // Assert
    expect(rawHtmlViolations).toEqual([]);
    expect(domainViolations).toEqual([]);
  });
});
