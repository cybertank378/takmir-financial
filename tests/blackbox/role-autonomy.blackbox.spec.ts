import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as fileStreamGet } from "@/app/api/files/[documentId]/route";
import { GET as fundsGet } from "@/app/api/funds/route";
import { POST as journalReversePost } from "@/app/api/journals/[id]/reverse/route";
import {
  GET as journalsGet,
  POST as journalsPost,
} from "@/app/api/journals/route";
import { PATCH as mosqueStatusPatch } from "@/app/api/mosques/[id]/status/route";
import { POST as mosquesSyncPost } from "@/app/api/mosques/sync/route";
import * as AuthContextModule from "@/security/AuthContext";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("Blackbox Role Autonomy — Platform vs Autonomous Mosque Roles (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("menolak SUPER_ADMIN dan ADMIN_LTMNU (403 Forbidden) pada GET/POST /api/journals, GET /api/funds, dan GET /api/files/[documentId]", async () => {
    for (const platformRole of ["SUPER_ADMIN", "ADMIN_LTMNU"] as const) {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: `u-${platformRole}`,
        role: platformRole,
        accessToken: "jwt-platform",
      });

      // Act
      const resJournalsGet = await journalsGet(
        new Request("http://localhost/api/journals", { method: "GET" }),
      );
      const resJournalsPost = await journalsPost(
        new Request("http://localhost/api/journals", {
          method: "POST",
          body: JSON.stringify({
            sourceType: "INCOME",
            transactionDate: "2026-12-18",
            description: "Uji akses platform",
            amount: 100000,
            fundId: VALID_UUID,
            debitAccountId: VALID_UUID,
            creditAccountId: VALID_UUID,
          }),
        }),
      );
      const resFundsGet = await fundsGet(
        new Request("http://localhost/api/funds", { method: "GET" }),
      );
      const resFileGet = await fileStreamGet(
        new NextRequest(`http://localhost/api/files/${VALID_UUID}`, {
          method: "GET",
        }),
        { params: Promise.resolve({ documentId: VALID_UUID }) },
      );

      // Assert
      expect(resJournalsGet.status).toBe(403);
      expect(resJournalsPost.status).toBe(403);
      expect(resFundsGet.status).toBe(403);
      expect(resFileGet.status).toBe(403);
    }
  });

  it("menolak OWNER dan TREASURER (403 Forbidden) saat memanggil POST /api/mosques/sync atau PATCH /api/mosques/[id]/status", async () => {
    for (const tenantRole of ["OWNER", "TREASURER"] as const) {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: `u-${tenantRole}`,
        tenantId: VALID_UUID,
        role: tenantRole,
        accessToken: "jwt-tenant",
      });

      // Act
      const resSync = await mosquesSyncPost(
        new Request("http://localhost/api/mosques/sync", { method: "POST" }),
      );
      const resStatus = await mosqueStatusPatch(
        new Request(`http://localhost/api/mosques/${VALID_UUID}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "SUSPENDED" }),
        }),
        { params: Promise.resolve({ id: VALID_UUID }) },
      );

      // Assert
      expect(resSync.status).toBe(403);
      expect(resStatus.status).toBe(403);
    }
  });

  it("menolak AUDITOR (403 Forbidden) saat memanggil POST /api/journals atau POST /api/journals/[id]/reverse", async () => {
    // Arrange
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u-auditor",
      tenantId: VALID_UUID,
      role: "AUDITOR",
      accessToken: "jwt-auditor",
    });

    // Act
    const resCreate = await journalsPost(
      new Request("http://localhost/api/journals", {
        method: "POST",
        body: JSON.stringify({
          sourceType: "INCOME",
          transactionDate: "2026-12-18",
          description: "Uji mutasi auditor",
          amount: 50000,
          fundId: VALID_UUID,
          debitAccountId: VALID_UUID,
          creditAccountId: VALID_UUID,
        }),
      }),
    );
    const resReverse = await journalReversePost(
      new Request(`http://localhost/api/journals/${VALID_UUID}/reverse`, {
        method: "POST",
        body: JSON.stringify({ reason: "Uji reversal auditor" }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );

    // Assert
    expect(resCreate.status).toBe(403);
    expect(resReverse.status).toBe(403);
  });

  it("menolak pengurus masjid (OWNER/TREASURER) yang belum terverifikasi atau belum berlangganan fitur keuangan (403 Forbidden)", async () => {
    // Arrange — Masjid masih PENDING verifikasi LTMNU
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u-owner-pending",
      tenantId: VALID_UUID,
      role: "OWNER",
      tenantStatus: "PENDING",
      subscriptionStatus: "ACTIVE",
      accessToken: "jwt-pending",
    });

    // Act
    const pendingJournals = await journalsGet(
      new Request("http://localhost/api/journals", { method: "GET" }),
    );
    const pendingFunds = await fundsGet(
      new Request("http://localhost/api/funds", { method: "GET" }),
    );
    const pendingBody = (await pendingJournals.json()) as {
      error?: { code?: string };
    };

    // Assert
    expect(pendingJournals.status).toBe(403);
    expect(pendingBody.error?.code).toBe("ERR_TENANT_NOT_VERIFIED");
    expect(pendingFunds.status).toBe(403);

    // Arrange — Masjid sudah ACTIVE, namun belum berlangganan fitur manajemen keuangan
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u-treasurer-free",
      tenantId: VALID_UUID,
      role: "TREASURER",
      tenantStatus: "ACTIVE",
      subscriptionStatus: "INACTIVE",
      accessToken: "jwt-unsubscribed",
    });

    // Act
    const unsubJournalsPost = await journalsPost(
      new Request("http://localhost/api/journals", {
        method: "POST",
        body: JSON.stringify({
          sourceType: "INCOME",
          transactionDate: "2026-12-18",
          description: "Uji tanpa langganan",
          amount: 100000,
          fundId: VALID_UUID,
          debitAccountId: VALID_UUID,
          creditAccountId: VALID_UUID,
        }),
      }),
    );
    const unsubBody = (await unsubJournalsPost.json()) as {
      error?: { code?: string };
    };

    // Assert
    expect(unsubJournalsPost.status).toBe(403);
    expect(unsubBody.error?.code).toBe("ERR_FINANCE_SUBSCRIPTION_REQUIRED");
  });
});
