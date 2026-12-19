import { fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { AdminLtmnuDashboard } from "@/sections/dashboard/pages/AdminLtmnuDashboardSection";
import { DashboardRoleRouter as DashboardPage } from "@/sections/dashboard/pages/DashboardRoleRouter";
import { StaffDashboard } from "@/sections/dashboard/pages/StaffDashboardSection";
import { SuperAdminDashboard } from "@/sections/dashboard/pages/SuperAdminDashboardSection";
import * as AuthContextModule from "@/security/AuthContext";
import { Permissions } from "@/security/Permissions";
import { evaluatePolicy } from "@/security/policyEngine";
import {
  hasRolePermission,
  isPlatformRole,
  isReadOnlyRole,
  isTenantRole,
  PLATFORM_ROLES,
  TENANT_ROLES,
} from "@/security/rbacConfig";
import {
  assertPlatformAccess,
  assertTenantAutonomousAccess,
  canAccessFinanceFlow,
} from "@/security/scopeGuard";
import { getSidebarMenu } from "@/security/sidebar/getSidebarMenu";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

const LTMNU_FIXTURE_MOSQUES: readonly MosqueResponseDTO[] = [
  {
    id: "4245c3ad-ec9d-4ce3-bf85-1181915cc62c",
    name: "Mushollah Birulwalidain",
    mosqueName: "Mushollah Birulwalidain",
    mosqueCode: "LTMNU-MU-T2 367112100300002",
    mosqueType: "MUSHOLLA",
    slug: "ltmnu-mu-t2-367112100300002",
    customDomain: null,
    customDomainStatus: "UNCONFIGURED",
    customDomainVerifyToken: null,
    customDomainVerifiedAt: null,
    address: "Jl. H. Djanim No. 99",
    region: "Karang Timur, Karang Tengah",
    latitude: -6.228449,
    longitude: 106.722251,
    timezone: "Asia/Jakarta",
    approvalThreshold: 1_000_000,
    publicTransparencyEnabled: true,
    planCode: "FREE",
    subscriptionPlan: "FREE",
    subscriptionStatus: "INACTIVE",
    activatedBy: "sa-1",
    syncedAt: "2026-12-17T17:50:58Z",
    createdAt: "2026-12-17T17:50:58Z",
    updatedAt: "2026-12-17T17:50:58Z",
    monthlyTransactions: 0,
    status: "PENDING",
    version: 1,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440009",
    name: "Masjid Jami Al Fattah",
    mosqueName: "Masjid Jami Al Fattah",
    mosqueCode: "LTMNU-MA-T2 367106100700001",
    mosqueType: "MASJID",
    slug: "ltmnu-ma-t2-367106100700001",
    customDomain: null,
    customDomainStatus: "UNCONFIGURED",
    customDomainVerifyToken: null,
    customDomainVerifiedAt: null,
    address: "Sudimara Timur, Ciledug",
    region: "Sudimara Timur, Ciledug",
    latitude: -6.23,
    longitude: 106.71,
    timezone: "Asia/Jakarta",
    approvalThreshold: 2_000_000,
    publicTransparencyEnabled: true,
    planCode: "PRO",
    subscriptionPlan: "PRO",
    subscriptionStatus: "ACTIVE",
    activatedBy: "sa-1",
    syncedAt: "2026-12-17T17:50:58Z",
    createdAt: "2026-12-17T17:50:58Z",
    updatedAt: "2026-12-17T17:50:58Z",
    monthlyTransactions: 120,
    status: "ACTIVE",
    version: 1,
  },
];

describe("RBAC, Scope Guard, Sidebar, & Role Dashboards (Triple-A)", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("getSidebarMenu memisahkan navigasi ke-6 role dan melarang menu keuangan bagi SUPER_ADMIN & ADMIN_LTMNU", () => {
    // Arrange
    const forbiddenForPlatform = [
      "/dashboard/journals",
      "/dashboard/funds",
      "/dashboard/accounts",
      "/dashboard/profile",
    ];

    // Act
    const superAdminHrefs = getSidebarMenu("SUPER_ADMIN", true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const adminLtmnuHrefs = getSidebarMenu("ADMIN_LTMNU", true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const ownerHrefs = getSidebarMenu("OWNER", true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const treasurerHrefs = getSidebarMenu("TREASURER", true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const auditorHrefs = getSidebarMenu("AUDITOR", true)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    const staffHrefs = getSidebarMenu("STAFF", true)
      .flatMap((g) => g.items)
      .map((i) => i.href);

    // Assert — Platform roles NEVER see autonomous finance menus
    for (const path of forbiddenForPlatform) {
      expect(superAdminHrefs).not.toContain(path);
      expect(adminLtmnuHrefs).not.toContain(path);
    }

    // Assert — ADMIN_LTMNU does NOT see billing or monitoring
    expect(adminLtmnuHrefs).not.toContain("/dashboard/billing");
    expect(adminLtmnuHrefs).not.toContain("/dashboard/monitoring");
    expect(adminLtmnuHrefs).toContain("/dashboard/verifications");
    expect(adminLtmnuHrefs).toContain("/dashboard/adoption");

    // Assert — Autonomous tenant roles see mosque menus according to permissions
    expect(ownerHrefs).toContain("/dashboard/journals");
    expect(ownerHrefs).toContain("/dashboard/users");
    expect(ownerHrefs).toContain("/dashboard/mosques");
    expect(treasurerHrefs).toContain("/dashboard/journals");
    expect(treasurerHrefs).not.toContain("/dashboard/users");
    expect(treasurerHrefs).not.toContain("/dashboard/mosques");
    expect(auditorHrefs).toContain("/dashboard/reports");
    expect(auditorHrefs).not.toContain("/dashboard/users");
    expect(auditorHrefs).not.toContain("/dashboard/mosques");
    expect(staffHrefs).toContain("/dashboard/journals");
    expect(staffHrefs).not.toContain("/dashboard/users");
    expect(staffHrefs).not.toContain("/dashboard/mosques");

    // Assert — Layar TV 16:9 sidebar href uses dynamic /public/<slug>/tv and hides when tenantSlug empty
    const ownerWithSlugHrefs = getSidebarMenu(
      "OWNER",
      true,
      true,
      "demo-al-ikhlas",
    )
      .flatMap((g) => g.items)
      .map((i) => i.href);
    expect(ownerWithSlugHrefs).toContain("/public/demo-al-ikhlas/tv");

    const ownerWithoutSlugLabels = getSidebarMenu("OWNER", true, true, "")
      .flatMap((g) => g.items)
      .map((i) => i.label);
    expect(ownerWithoutSlugLabels).not.toContain("Layar TV 16:9");

    // Assert — Tenant belum terverifikasi / belum berlangganan (canUseFinance=false) tidak melihat menu keuangan
    const unsubscribedOwnerHrefs = getSidebarMenu("OWNER", true, false)
      .flatMap((g) => g.items)
      .map((i) => i.href);
    expect(unsubscribedOwnerHrefs).toContain("/dashboard");
    expect(unsubscribedOwnerHrefs).toContain("/dashboard/mosques");
    expect(unsubscribedOwnerHrefs).not.toContain("/dashboard/journals");
    expect(unsubscribedOwnerHrefs).not.toContain("/dashboard/funds");
    expect(unsubscribedOwnerHrefs).not.toContain("/dashboard/accounts");
    expect(unsubscribedOwnerHrefs).not.toContain("/dashboard/reports");
    expect(unsubscribedOwnerHrefs).not.toContain("/dashboard/donations");
  });

  it("melarang permission finansial bagi SUPER_ADMIN & ADMIN_LTMNU serta menegakkan syarat verifikasi & langganan aktif bagi pengurus masjid", () => {
    // Arrange
    const financialPerms = [
      Permissions.JOURNALS_READ,
      Permissions.JOURNALS_CREATE,
      Permissions.FUNDS_READ,
      Permissions.ACCOUNTS_READ,
      Permissions.REPORTS_READ,
      Permissions.DONATIONS_READ,
    ];

    // Act & Assert — SUPER_ADMIN & ADMIN_LTMNU tidak memiliki izin finansial apapun
    for (const role of PLATFORM_ROLES) {
      for (const perm of financialPerms) {
        expect(hasRolePermission(role, perm)).toBe(false);
      }
    }

    // Act & Assert — canAccessFinanceFlow positif & negatif
    expect(canAccessFinanceFlow("ACTIVE", "ACTIVE")).toBe(true);
    expect(canAccessFinanceFlow("PENDING", "ACTIVE")).toBe(false);
    expect(canAccessFinanceFlow("ACTIVE", "INACTIVE")).toBe(false);
    expect(canAccessFinanceFlow("SUSPENDED", "ACTIVE")).toBe(false);
    expect(canAccessFinanceFlow(undefined, undefined)).toBe(false);

    // Act & Assert — assertTenantAutonomousAccess menolak masjid PENDING & langganan INACTIVE
    const pendingRes = assertTenantAutonomousAccess(
      {
        userId: "u-1",
        tenantId: "t-1",
        role: "OWNER",
        tenantStatus: "PENDING",
        subscriptionStatus: "ACTIVE",
      },
      "GET",
    );
    expect(pendingRes.isFailure).toBe(true);
    expect(pendingRes.getError().statusCode).toBe(403);
    expect(pendingRes.getError().code).toBe("ERR_TENANT_NOT_VERIFIED");

    const unsubscribedRes = assertTenantAutonomousAccess(
      {
        userId: "u-1",
        tenantId: "t-1",
        role: "OWNER",
        tenantStatus: "ACTIVE",
        subscriptionStatus: "INACTIVE",
      },
      "POST",
    );
    expect(unsubscribedRes.isFailure).toBe(true);
    expect(unsubscribedRes.getError().statusCode).toBe(403);
    expect(unsubscribedRes.getError().code).toBe(
      "ERR_FINANCE_SUBSCRIPTION_REQUIRED",
    );

    const verifiedAndSubscribed = assertTenantAutonomousAccess(
      {
        userId: "u-1",
        tenantId: "t-1",
        role: "OWNER",
        tenantStatus: "ACTIVE",
        subscriptionStatus: "ACTIVE",
      },
      "POST",
    );
    expect(verifiedAndSubscribed.isSuccess).toBe(true);
  });

  it("scopeGuard & policyEngine menegakkan assertTenantAutonomousAccess, assertPlatformAccess, dan read-only AUDITOR", async () => {
    // Arrange
    expect(PLATFORM_ROLES).toEqual(["SUPER_ADMIN", "ADMIN_LTMNU"]);
    expect(TENANT_ROLES).toEqual(["OWNER", "TREASURER", "AUDITOR", "STAFF"]);
    expect(isPlatformRole("ADMIN_LTMNU")).toBe(true);
    expect(isTenantRole("STAFF")).toBe(true);
    expect(isReadOnlyRole("AUDITOR")).toBe(true);

    // Act & Assert — Positif: TENANT_ROLES dengan tenantId lolos assertTenantAutonomousAccess
    for (const role of TENANT_ROLES) {
      const ok = assertTenantAutonomousAccess(
        { userId: "u-1", tenantId: "t-1", role },
        "GET",
      );
      expect(ok.isSuccess).toBe(true);
    }

    // Act & Assert — Negatif: PLATFORM_ROLES & missing tenantId ditolak 403
    for (const role of PLATFORM_ROLES) {
      const denied = assertTenantAutonomousAccess(
        { userId: "sa-1", tenantId: "t-1", role },
        "GET",
      );
      expect(denied.isFailure).toBe(true);
      expect(denied.getError().statusCode).toBe(403);
    }
    expect(
      assertTenantAutonomousAccess(
        { userId: "u-1", role: "OWNER" },
        "GET",
      ).getError().statusCode,
    ).toBe(403);

    // Act & Assert — Negatif: AUDITOR ditolak 403 pada metode mutasi
    for (const method of ["POST", "PATCH", "PUT", "DELETE"]) {
      const guardRes = assertTenantAutonomousAccess(
        { userId: "aud-1", tenantId: "t-1", role: "AUDITOR" },
        method,
      );
      expect(guardRes.isFailure).toBe(true);
      expect(guardRes.getError().statusCode).toBe(403);

      const policyRes = await evaluatePolicy(
        { userId: "aud-1", tenantId: "t-1", role: "AUDITOR" },
        Permissions.JOURNALS_READ,
        { httpMethod: method },
      );
      expect(policyRes.isFailure).toBe(true);
      expect(policyRes.getError().statusCode).toBe(403);
    }

    // Act & Assert — assertPlatformAccess positif vs negatif
    expect(
      assertPlatformAccess({ userId: "sa-1", role: "SUPER_ADMIN" }).isSuccess,
    ).toBe(true);
    expect(
      assertPlatformAccess({ userId: "adm-1", role: "ADMIN_LTMNU" }, [
        "ADMIN_LTMNU",
      ]).isSuccess,
    ).toBe(true);
    expect(
      assertPlatformAccess({
        userId: "u-1",
        tenantId: "t-1",
        role: "OWNER",
      }).getError().statusCode,
    ).toBe(403);
  });

  it("merender AdminLtmnuDashboard, StaffDashboard, dan memetakan seluruh 6 role di dashboard/page.tsx", async () => {
    // Arrange & Act — AdminLtmnuDashboard
    const { unmount } = render(
      createElement(AdminLtmnuDashboard, {
        initialMosques: LTMNU_FIXTURE_MOSQUES,
      }),
    );

    // Assert — AdminLtmnuDashboard KPIs & filter jenis (tanpa KPI keuangan)
    expect(screen.getByText("Total Masjid Binaan")).toBeTruthy();
    expect(screen.getByText("Total Musholla Binaan")).toBeTruthy();
    expect(screen.getByText("Adopsi Transparansi Publik")).toBeTruthy();
    expect(screen.getByText("Sebaran per Wilayah / Kecamatan")).toBeTruthy();
    expect(screen.getByText("Antrean Verifikasi Tenant Baru")).toBeTruthy();
    expect(screen.queryByText(/Rp\s?\d/i)).toBeNull();

    fireEvent.change(screen.getByLabelText("Filter jenis tempat ibadah"), {
      target: { value: "MUSHOLLA" },
    });
    expect(
      screen.getAllByText("Mushollah Birulwalidain").length,
    ).toBeGreaterThan(0);
    unmount();

    // Arrange & Act — SuperAdminDashboard (hanya KPI platform, TANPA KPI keuangan/MRR/Donasi QRIS)
    const { unmount: unmountSuperAdmin } = render(
      createElement(SuperAdminDashboard, {
        initialMosques: LTMNU_FIXTURE_MOSQUES,
      }),
    );
    expect(screen.getByText("Total Masjid Aktif")).toBeTruthy();
    expect(screen.getByText("Berlangganan Keuangan Aktif")).toBeTruthy();
    expect(screen.getByText("Transparansi Publik Aktif")).toBeTruthy();
    expect(screen.getAllByText("Menunggu Verifikasi").length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText(/Pendapatan Langganan MRR/i)).toBeNull();
    expect(screen.queryByText(/Total Volume Donasi QRIS/i)).toBeNull();
    expect(screen.queryByText(/Rp\s?\d/i)).toBeNull();
    unmountSuperAdmin();

    // Arrange & Act — StaffDashboard (tanpa tombol Approve/Reversal/Tutup Buku/Pengurus)
    const { unmount: unmountStaff } = render(createElement(StaffDashboard));
    expect(screen.getByText("Aktivitas & Draft Catatan Harian")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Portal Publik/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Layar TV/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Approve/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Tutup Buku/i })).toBeNull();
    unmountStaff();

    // Arrange & Act — DashboardPage switcher untuk ADMIN_LTMNU & STAFF
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValueOnce({
      userId: "ltmnu-1",
      role: "ADMIN_LTMNU",
      accessToken: "jwt-ltmnu",
    });
    const ltmnuPage = await DashboardPage();
    expect(ltmnuPage.type).toBe(AdminLtmnuDashboard);

    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValueOnce({
      userId: "staff-1",
      tenantId: "t-1",
      role: "STAFF",
      accessToken: "jwt-staff",
    });
    const staffPage = await DashboardPage();
    expect(staffPage.type).toBe(StaffDashboard);
  });
});
