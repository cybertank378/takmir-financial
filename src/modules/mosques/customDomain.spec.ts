import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { TENANT_DOMAIN_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { RemoveCustomDomainUseCase } from "@/modules/mosques/application/usecases/RemoveCustomDomainUseCase";
import { SetCustomDomainUseCase } from "@/modules/mosques/application/usecases/SetCustomDomainUseCase";
import { VerifyCustomDomainUseCase } from "@/modules/mosques/application/usecases/VerifyCustomDomainUseCase";
import { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";
import { CustomDomain } from "@/modules/mosques/domain/value-objects/CustomDomain";
import {
  MosqueSlug,
  RESERVED_SLUGS,
} from "@/modules/mosques/domain/value-objects/MosqueSlug";
import {
  proxy,
  resolveTenantDomainFromHost,
  resolveTenantSlugFromHost,
} from "@/proxy";

function createMosqueFixture(
  overrides: Partial<{
    customDomain: string | null;
    customDomainStatus: "UNCONFIGURED" | "PENDING_DNS" | "VERIFIED" | "FAILED";
    customDomainVerifyToken: string | null;
    customDomainVerifiedAt: string | null;
  }> = {},
): MosqueEntity {
  const slug = MosqueSlug.create("al-ikhlas").getValue();
  return MosqueEntity.create({
    id: "m-1",
    name: "Masjid Agung Al-Ikhlas",
    slug,
    customDomain: overrides.customDomain ?? null,
    customDomainStatus: overrides.customDomainStatus ?? "UNCONFIGURED",
    customDomainVerifyToken: overrides.customDomainVerifyToken ?? null,
    customDomainVerifiedAt: overrides.customDomainVerifiedAt ?? null,
    timezone: "Asia/Jakarta",
    approvalThreshold: 1_000_000,
    publicTransparencyEnabled: true,
    status: "ACTIVE",
    version: 1,
  });
}

describe("Subdomain & Custom Domain Suite (Triple-A)", () => {
  it("MosqueSlug menerima slug valid dan menolak seluruh RESERVED_SLUGS", () => {
    // Arrange & Act
    const valid = MosqueSlug.create("masjid-al-ikhlas");

    // Assert (positif)
    expect(valid.isSuccess).toBe(true);
    expect(valid.getValue().value).toBe("masjid-al-ikhlas");

    // Assert (negatif — semua reserved slug wajib ditolak)
    for (const reserved of [
      "api",
      "www",
      "takmirdigital",
      "admin",
      "app",
      "auth",
      "mail",
      "cname",
      "static",
      "cdn",
      "status",
      "docs",
    ]) {
      expect(RESERVED_SLUGS.has(reserved)).toBe(true);
      const res = MosqueSlug.create(reserved);
      expect(res.isFailure).toBe(true);
      expect(res.getError().code).toBe("ERR_RESERVED_MOSQUE_SLUG");
    }
  });

  it("CustomDomain VO memvalidasi FQDN valid dan menolak URL, IP, localhost, serta subdomain platform", () => {
    // Arrange & Act (positif)
    const valid = CustomDomain.create("Keuangan.MasjidAlIkhlas.or.id");

    // Assert (positif)
    expect(valid.isSuccess).toBe(true);
    expect(valid.getValue().value).toBe("keuangan.masjidalikhlas.or.id");

    // Act & Assert (negatif)
    const invalidInputs = [
      "",
      "https://keuangan.masjidalikhlas.or.id",
      "http://masjid.or.id",
      "masjid.or.id/path",
      "masjid.or.id:3000",
      "localhost",
      "al-ikhlas.localhost",
      "127.0.0.1",
      "192.168.1.10",
      "ltmnukotatangerang.com",
      "al-ikhlas.ltmnukotatangerang.com",
      "singlelabel",
    ];
    for (const bad of invalidInputs) {
      expect(CustomDomain.create(bad).isFailure).toBe(true);
    }
  });

  it("proxy.ts meresolusi subdomain MVP, custom domain, dan mengabaikan reserved host", () => {
    // Arrange
    const reqSubdomain = new NextRequest("http://localhost/public/tv", {
      headers: { host: "al-ikhlas.ltmnukotatangerang.com" },
    });
    const reqCustom = new NextRequest("http://localhost/public/tv", {
      headers: { host: "keuangan.masjidalikhlas.or.id" },
    });
    const reqReserved = new NextRequest("http://localhost/login", {
      headers: { host: "takmirdigital.ltmnukotatangerang.com" },
    });

    // Act
    const resSub = proxy(reqSubdomain);
    const resCustom = proxy(reqCustom);
    const resReserved = proxy(reqReserved);

    // Assert — helper functions
    expect(resolveTenantSlugFromHost("al-ikhlas.ltmnukotatangerang.com")).toBe(
      "al-ikhlas",
    );
    expect(
      resolveTenantDomainFromHost("al-ikhlas.ltmnukotatangerang.com"),
    ).toBeUndefined();

    expect(
      resolveTenantSlugFromHost("keuangan.masjidalikhlas.or.id"),
    ).toBeUndefined();
    expect(resolveTenantDomainFromHost("keuangan.masjidalikhlas.or.id")).toBe(
      "keuangan.masjidalikhlas.or.id",
    );

    expect(
      resolveTenantSlugFromHost("takmirdigital.ltmnukotatangerang.com"),
    ).toBeUndefined();
    expect(
      resolveTenantDomainFromHost("takmirdigital.ltmnukotatangerang.com"),
    ).toBeUndefined();

    // Assert — proxy headers override
    expect(
      resSub.headers.get(`x-middleware-request-${TENANT_SLUG_HEADER}`),
    ).toBe("al-ikhlas");
    expect(
      resSub.headers.get(`x-middleware-request-${TENANT_DOMAIN_HEADER}`),
    ).toBeNull();

    expect(
      resCustom.headers.get(`x-middleware-request-${TENANT_DOMAIN_HEADER}`),
    ).toBe("keuangan.masjidalikhlas.or.id");
    expect(
      resCustom.headers.get(`x-middleware-request-${TENANT_SLUG_HEADER}`),
    ).toBeNull();

    expect(
      resReserved.headers.get(`x-middleware-request-${TENANT_SLUG_HEADER}`),
    ).toBeNull();
    expect(
      resReserved.headers.get(`x-middleware-request-${TENANT_DOMAIN_HEADER}`),
    ).toBeNull();
  });

  it("SetCustomDomainUseCase, VerifyCustomDomainUseCase, dan RemoveCustomDomainUseCase menangani kasus positif & negatif", async () => {
    // Arrange
    const repoMock: IMosqueRepository = {
      getMyMosqueProfile: vi.fn(),
      updateMyMosqueProfile: vi.fn(),
      getById: vi.fn(),
      updateById: vi.fn(),
      paginate: vi.fn(),
      setCustomDomain: vi.fn(async (domain, token) =>
        Result.ok(
          createMosqueFixture({
            customDomain: domain,
            customDomainStatus: "PENDING_DNS",
            customDomainVerifyToken: token,
          }),
        ),
      ),
      verifyCustomDomain: vi.fn(async () =>
        Result.ok(
          createMosqueFixture({
            customDomain: "keuangan.masjidalikhlas.or.id",
            customDomainStatus: "VERIFIED",
            customDomainVerifyToken: "takmiramanah-verify=abc123",
            customDomainVerifiedAt: "2026-12-17T10:00:00Z",
          }),
        ),
      ),
      removeCustomDomain: vi.fn(async () => Result.ok(createMosqueFixture())),
    };

    const setUseCase = new SetCustomDomainUseCase(repoMock);
    const verifyUseCase = new VerifyCustomDomainUseCase(repoMock);
    const removeUseCase = new RemoveCustomDomainUseCase(repoMock);

    const ownerCtx = { userId: "u-owner", tenantId: "m-1", role: "OWNER" };
    const treasurerCtx = {
      userId: "u-treas",
      tenantId: "m-1",
      role: "TREASURER",
    };

    // Act & Assert — Negatif: TREASURER ditolak 403
    const forbidden = await setUseCase.execute({
      context: treasurerCtx,
      dto: { customDomain: "keuangan.masjidalikhlas.or.id" },
    });
    expect(forbidden.isFailure).toBe(true);
    expect(forbidden.getError().statusCode).toBe(403);

    // Act & Assert — Negatif: domain platform ditolak
    const invalidDomain = await setUseCase.execute({
      context: ownerCtx,
      dto: { customDomain: "al-ikhlas.ltmnukotatangerang.com" },
    });
    expect(invalidDomain.isFailure).toBe(true);
    expect(invalidDomain.getError().code).toBe(
      "ERR_PLATFORM_DOMAIN_NOT_ALLOWED",
    );

    // Act & Assert — Positif: OWNER set custom domain -> PENDING_DNS + CNAME & TXT
    const setupRes = await setUseCase.execute({
      context: ownerCtx,
      dto: { customDomain: "keuangan.masjidalikhlas.or.id" },
    });
    expect(setupRes.isSuccess).toBe(true);
    const setup = setupRes.getValue();
    expect(setup.customDomainStatus).toBe("PENDING_DNS");
    expect(setup.dnsRecords).toHaveLength(2);
    expect(setup.dnsRecords[0]).toEqual({
      type: "CNAME",
      host: "keuangan.masjidalikhlas.or.id",
      value: "cname.ltmnukotatangerang.com",
    });
    expect(setup.dnsRecords[1]?.type).toBe("TXT");
    expect(setup.dnsRecords[1]?.host).toBe(
      "_takmiramanah-verify.keuangan.masjidalikhlas.or.id",
    );

    // Act & Assert — Positif: VerifyCustomDomainUseCase -> VERIFIED
    const verifyRes = await verifyUseCase.execute({ context: ownerCtx });
    expect(verifyRes.isSuccess).toBe(true);
    expect(verifyRes.getValue().customDomainStatus).toBe("VERIFIED");

    // Act & Assert — Positif: RemoveCustomDomainUseCase -> UNCONFIGURED
    const removeRes = await removeUseCase.execute({ context: ownerCtx });
    expect(removeRes.isSuccess).toBe(true);
    expect(removeRes.getValue().customDomain).toBeNull();
    expect(removeRes.getValue().customDomainStatus).toBe("UNCONFIGURED");
  });

  it("MosqueAuthorizationPolicy membatasi perubahan slug hanya untuk SUPER_ADMIN dan customDomain untuk OWNER/SUPER_ADMIN", () => {
    // Arrange
    const superAdmin = { userId: "sa-1", role: "SUPER_ADMIN" };
    const owner = { userId: "u-1", tenantId: "m-1", role: "OWNER" };
    const treasurer = { userId: "u-2", tenantId: "m-1", role: "TREASURER" };

    // Act & Assert — Slug hanya SUPER_ADMIN
    expect(MosqueAuthorizationPolicy.canChangeSlug(superAdmin).isSuccess).toBe(
      true,
    );
    expect(MosqueAuthorizationPolicy.canChangeSlug(owner).isFailure).toBe(true);
    expect(
      MosqueAuthorizationPolicy.canUpdateProfile(owner, {
        slug: "baru",
      }).getError().code,
    ).toBe("ERR_FORBIDDEN_SLUG_UPDATE");

    // Act & Assert — Custom domain: OWNER (masjid sendiri) & SUPER_ADMIN ok; lintas tenant & TREASURER ditolak
    expect(
      MosqueAuthorizationPolicy.canManageCustomDomain(owner, "m-1").isSuccess,
    ).toBe(true);
    expect(
      MosqueAuthorizationPolicy.canManageCustomDomain(superAdmin, "m-2")
        .isSuccess,
    ).toBe(true);
    expect(
      MosqueAuthorizationPolicy.canManageCustomDomain(owner, "m-2").isFailure,
    ).toBe(true);
    expect(
      MosqueAuthorizationPolicy.canManageCustomDomain(treasurer, "m-1")
        .isFailure,
    ).toBe(true);
  });
});
