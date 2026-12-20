import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { TENANT_DOMAIN_HEADER, TENANT_SLUG_HEADER } from "@/libs/constants/app";
import { runWithContext } from "@/libs/requestContext";
import { GetTenantContextUseCase } from "@/modules/auth/application/usecases/GetTenantContextUseCase";
import { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { AuthController } from "@/modules/auth/infrastructure/http/AuthController";
import { AuthRepository } from "@/modules/auth/infrastructure/repo/AuthRepository";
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

  it("GetTenantContextUseCase & AuthRepository meresolusi identitas masjid dari x-tenant-domain dan mengembalikan null saat 404 (Triple-A)", async () => {
    // Arrange
    const repo = new AuthRepository("http://127.0.0.1:2000");
    const useCase = new GetTenantContextUseCase(repo);
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            verified: true,
            tenant: {
              slug: "al-ikhlas",
              mosque_name: "Masjid Agung Al-Ikhlas",
              mosque_code: "LTMNU-367101",
              mosque_type: "MASJID",
              region: "Kec. Tangerang",
              status: "ACTIVE",
            },
          },
        }),
        { status: 200 },
      ),
    );

    // Act — Positif: domain terverifikasi
    const found = await useCase.execute({
      domain: "Keuangan.MasjidAlIkhlas.or.id",
    });

    // Assert
    expect(found.isSuccess).toBe(true);
    expect(found.getValue()).toEqual({
      slug: "al-ikhlas",
      mosqueName: "Masjid Agung Al-Ikhlas",
      mosqueCode: "LTMNU-367101",
      mosqueType: "MASJID",
      region: "Kec. Tangerang",
      address: null,
      status: "ACTIVE",
      publicTransparencyEnabled: true,
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "http://127.0.0.1:2000/api/v1/public/domains/check?domain=keuangan.masjidalikhlas.or.id",
      expect.objectContaining({ method: "GET" }),
    );

    // Act — Negatif: domain belum VERIFIED (404 dari backend)
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Domain not verified" }), {
        status: 404,
      }),
    );
    const notVerified = await useCase.execute({
      domain: "belum-aktif.masjid.id",
    });

    // Assert
    expect(notVerified.isSuccess).toBe(true);
    expect(notVerified.getValue()).toBeNull();

    // Act — Negatif: tanpa slug maupun domain
    const emptyRes = await useCase.execute({});
    expect(emptyRes.isSuccess).toBe(true);
    expect(emptyRes.getValue()).toBeNull();
    fetchSpy.mockRestore();
  });

  it("AuthController.getTenantContext membaca x-tenant-domain dan menulis host-only cookie tanpa Domain=.ltmnukotatangerang.com", async () => {
    // Arrange
    const getPublicTenantIdentity = vi.fn(async () =>
      Result.ok({
        slug: "al-ikhlas",
        mosqueName: "Masjid Agung Al-Ikhlas",
        mosqueCode: "LTMNU-01",
        mosqueType: "MASJID",
        region: "Kota Tangerang",
        address: null,
        status: "ACTIVE",
        publicTransparencyEnabled: true,
      }),
    );
    const session = AuthSession.create({
      id: "u-1",
      userId: "u-1",
      tenantId: "t-1",
      tenantSlug: "al-ikhlas",
      role: "OWNER",
      fullName: "H. Ahmad",
      email: "ahmad@masjidalikhlas.or.id",
      accessToken: "header.payload.sig",
    });
    const stubRepo: IAuthRepository = {
      login: vi.fn(async () => Result.ok(session)),
      refreshToken: vi.fn(),
      logout: vi.fn(),
      verifyEmail: vi.fn(),
      getPublicTenantIdentity,
    };
    const controller = new AuthController({
      loginUseCase: { execute: vi.fn(async () => Result.ok(session)) } as never,
      refreshTokenUseCase: { execute: vi.fn() } as never,
      logoutUseCase: { execute: vi.fn() } as never,
      verifyEmailUseCase: { execute: vi.fn() } as never,
      getTenantContextUseCase: new GetTenantContextUseCase(stubRepo),
    });

    // Act — 1. tenantContext dari RequestContext x-tenant-domain
    const ctxRes = await runWithContext(
      { requestId: "req-cd-1", tenantDomain: "keuangan.masjidalikhlas.or.id" },
      () =>
        controller.getTenantContext(
          new Request(
            "https://keuangan.masjidalikhlas.or.id/api/auth/tenant-context",
          ),
        ),
    );
    const ctxJson = (await ctxRes.json()) as {
      data?: { slug?: string; mosqueName?: string } | null;
    };

    // Assert
    expect(ctxRes.status).toBe(200);
    expect(getPublicTenantIdentity).toHaveBeenCalledWith({
      domain: "keuangan.masjidalikhlas.or.id",
    });
    expect(ctxJson.data?.slug).toBe("al-ikhlas");
    expect(ctxJson.data?.mosqueName).toBe("Masjid Agung Al-Ikhlas");

    // Act — 2. Login pada custom domain menghasilkan host-only cookie (tanpa Domain=)
    const loginRes = await controller.login(
      new Request("https://keuangan.masjidalikhlas.or.id/api/auth/login", {
        method: "POST",
        headers: {
          host: "keuangan.masjidalikhlas.or.id",
          "x-forwarded-host": "keuangan.masjidalikhlas.or.id",
        },
        body: JSON.stringify({
          identifier: "ahmad@masjidalikhlas.or.id",
          password: "password123",
        }),
      }),
    );

    // Assert — Set-Cookie bersifat host-only (Path=/) dan tidak mengikat Domain=.ltmnukotatangerang.com
    const setCookieHeader = loginRes.headers.get("set-cookie") ?? "";
    expect(loginRes.status).toBe(200);
    expect(setCookieHeader).toContain("takmir_session=");
    expect(setCookieHeader).toContain("takmir_ctx=");
    expect(setCookieHeader).toContain("Path=/");
    expect(setCookieHeader.toLowerCase()).not.toContain("domain=");
  });
});
