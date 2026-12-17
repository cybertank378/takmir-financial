import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/DomainError";
import { runWithContext } from "@/libs/requestContext";
import { CsvExportAdapter } from "./CsvExportAdapter";
import { HttpResultHandler } from "./HttpResultHandler";
import { LocalFileStorageService } from "./LocalFileStorageService";
import { parseQueryParams } from "./QueryParams";
import { RouteParamHelper } from "./RouteParamHelper";
import { runWithRequestContext } from "./runWithRequestContext";
import { validateAuthorization } from "./validators/validateAuthorization";

describe("Core Utils (Triple-A)", () => {
  it("handles HttpResultHandler paginated, meta, and non-array error details", async () => {
    // Arrange & Act
    const paginatedNoMeta = HttpResultHandler.paginated([{ id: 1 }], {
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
    const paginatedWithContext = runWithContext({ requestId: "req_pag" }, () =>
      HttpResultHandler.paginated(
        [{ id: 2 }],
        { page: 1, limit: 10, total: 1, totalPages: 1 },
        { message: "Custom", status: 201, meta: { extra: true } },
      ),
    );
    const okNoMeta = HttpResultHandler.fromResult(Result.ok({ ok: true }));
    const errNonArrayDetails = HttpResultHandler.fromError(
      new DomainError("Err", { details: { foo: "bar" } }),
    );

    // Assert
    expect(paginatedNoMeta.status).toBe(200);
    expect((await paginatedWithContext.json()).meta).toEqual({
      extra: true,
      requestId: "req_pag",
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    expect(okNoMeta.status).toBe(200);
    expect((await errNonArrayDetails.json()).error.details).toBeUndefined();
  });

  it("handles CsvExportAdapter with Date values and newline escaping", () => {
    // Arrange
    const date = new Date("2026-12-17T00:00:00.000Z");

    // Act
    const csv = CsvExportAdapter.generate(
      [{ createdAt: date, text: "Line1\nLine2" }],
      [
        { header: "Tanggal", key: "createdAt" },
        { header: "Teks", key: "text" },
      ],
    );

    // Assert
    expect(csv).toContain("2026-12-17T00:00:00.000Z");
    expect(csv).toContain('"Line1\nLine2"');
  });

  it("parses QueryParams from string, URL, and URLSearchParams with positive and negative values", () => {
    // Arrange
    const urlObj = new URL(
      "http://localhost/api?page=2&limit=50&sortBy=createdAt&sortOrder=DESC&search=infaq&status=POSTED&empty=",
    );
    const searchParams = new URLSearchParams("sortOrder=invalid");

    // Act
    const fromUrl = parseQueryParams(urlObj);
    const fromString = parseQueryParams("/api?page=1&sortOrder=asc");
    const fromParams = parseQueryParams(searchParams);

    // Assert
    expect(fromUrl).toEqual({
      page: 2,
      limit: 50,
      offset: 50,
      sortBy: "createdAt",
      sortOrder: "desc",
      search: "infaq",
      filters: { status: "POSTED" },
    });
    expect(fromString.sortOrder).toBe("asc");
    expect(fromParams.sortOrder).toBeUndefined();
  });

  it("validates RouteParamHelper required and UUID params", () => {
    // Arrange
    const validUuid = "550e8400-e29b-41d4-a716-446655440000";

    // Act & Assert
    expect(
      RouteParamHelper.getRequiredParam(
        { slug: ["a", "b"] },
        "slug",
      ).getValue(),
    ).toBe("a");
    expect(
      RouteParamHelper.getRequiredParam({ slug: " " }, "slug").isFailure,
    ).toBe(true);
    expect(RouteParamHelper.getUuidParam({ id: validUuid }).getValue()).toBe(
      validUuid,
    );
    expect(RouteParamHelper.getUuidParam({ id: "not-a-uuid" }).isFailure).toBe(
      true,
    );
    expect(RouteParamHelper.getUuidParam({}).isFailure).toBe(true);
  });

  it("runs handlers inside runWithRequestContext and catches unhandled exceptions", async () => {
    // Arrange
    const reqWithHeaders = new Request("http://localhost/api/test", {
      headers: {
        "x-request-id": "req_custom",
        "x-tenant-slug": "al-ikhlas",
        "x-tenant-id": "t-1",
        "x-user-id": "u-1",
        "x-user-role": "OWNER",
      },
    });
    const reqNoHeaders = new Request("http://localhost/api/fail");

    // Act
    const okRes = await runWithRequestContext(reqWithHeaders, async (ctx) => {
      return Response.json({ ctx });
    });
    const errRes = await runWithRequestContext(reqNoHeaders, async () => {
      throw new Error("Unhandled crash");
    });
    const errPrimitiveRes = await runWithRequestContext(
      reqNoHeaders,
      async () => {
        throw "String crash";
      },
    );

    // Assert
    expect(okRes.headers.get("x-request-id")).toBe("req_custom");
    expect((await okRes.json()).ctx.tenantSlug).toBe("al-ikhlas");
    expect(errRes.status).toBe(500);
    expect(errRes.headers.get("x-request-id")).toMatch(/^req_/);
    expect(errPrimitiveRes.status).toBe(500);
  });

  it("saves, reads, removes, and blocks traversal in LocalFileStorageService", async () => {
    // Arrange
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "takmir-storage-"));
    const storage = new LocalFileStorageService(tempDir);

    try {
      // Act: Save with folder & without folder
      const saved1 = await storage.save(
        new TextEncoder().encode("kwitansi-1"),
        "txt",
        { folder: "tenant-1/receipts", contentType: "text/plain" },
      );
      const saved2 = await storage.save(new Uint8Array([65, 66]), ".bin");

      // Assert: Read & verify content
      expect(saved1.storageKey).toMatch(
        /^tenant-1\/receipts\/[a-f0-9-]+\.txt$/,
      );
      const read1 = await storage.read(saved1.storageKey);
      expect(read1).not.toBeNull();
      expect(new TextDecoder().decode(read1 ?? new Uint8Array())).toBe(
        "kwitansi-1",
      );
      expect((await storage.read(saved2.storageKey))?.byteLength).toBe(2);

      // Act: Remove & verify null on missing
      await storage.remove(saved1.storageKey);
      expect(await storage.read(saved1.storageKey)).toBeNull();
      await expect(storage.remove(saved1.storageKey)).resolves.toBeUndefined();

      // Negative: invalid extension, invalid folder, & path traversal
      await expect(storage.save(new Uint8Array([1]), "exe!@#")).rejects.toThrow(
        /Ekstensi file tidak valid/,
      );
      await expect(
        storage.save(new Uint8Array([1]), "jpg", { folder: "../secret" }),
      ).rejects.toThrow(/Nama folder penyimpanan tidak valid/);
      await expect(
        storage.save(new Uint8Array([1]), "jpg", { folder: "   " }),
      ).rejects.toThrow(/Nama folder penyimpanan tidak valid/);
      await expect(storage.read("../etc/passwd")).rejects.toThrow(
        /Akses path penyimpanan tidak valid/,
      );
      await expect(storage.remove("/root/secret.png")).rejects.toThrow(
        /Akses path penyimpanan tidak valid/,
      );

      // Negative: resolveSafePath outside baseDir
      const resolveSafePath = (
        storage as unknown as { resolveSafePath: (p: string) => string }
      ).resolveSafePath.bind(storage);
      vi.spyOn(path, "resolve").mockReturnValueOnce("C:\\outside\\secret.txt");
      expect(() => resolveSafePath("escape.txt")).toThrow(
        /Akses path penyimpanan tidak valid/,
      );
      vi.restoreAllMocks();
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("evaluates validateAuthorization for missing auth, denied condition, and allowed access", async () => {
    // Arrange
    const rule = {
      action: "approve",
      resource: "journal",
      condition: (ctx: { role: string }) => ctx.role === "OWNER",
    };

    // Act & Assert
    expect(
      (await validateAuthorization(rule, null)).getError().statusCode,
    ).toBe(401);
    expect(
      (
        await validateAuthorization(rule, {
          userId: "u2",
          role: "TREASURER",
        })
      ).getError().statusCode,
    ).toBe(403);
    expect(
      (
        await validateAuthorization(rule, {
          userId: "u1",
          role: "OWNER",
        })
      ).isSuccess,
    ).toBe(true);
    expect(
      (
        await validateAuthorization(
          { action: "read", resource: "fund" },
          { userId: "u1", role: "STAFF" },
        )
      ).isSuccess,
    ).toBe(true);
  });
});
