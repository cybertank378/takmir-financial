import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GET as pledgesGet,
  POST as pledgesPost,
} from "@/app/api/pledges/route";
import { POST as reconciliationMatchPost } from "@/app/api/reconciliation/[id]/match/route";
import {
  GET as reconciliationGet,
  POST as reconciliationPost,
} from "@/app/api/reconciliation/route";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { CustomDomainCard } from "@/sections/mosques/molecules/CustomDomainCard";
import * as AuthContextModule from "@/security/AuthContext";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";
const JOURNAL_UUID = "550e8400-e29b-41d4-a716-446655440001";

function createMosqueFixture(
  overrides: Partial<MosqueResponseDTO> = {},
): MosqueResponseDTO {
  return {
    id: VALID_UUID,
    name: "Masjid Jami Al-Ikhlas",
    mosqueName: "Masjid Jami Al-Ikhlas",
    mosqueCode: "LTMNU-MA-001",
    mosqueType: "MASJID",
    slug: "al-ikhlas",
    customDomain: null,
    customDomainStatus: "UNCONFIGURED",
    customDomainVerifyToken: null,
    customDomainVerifiedAt: null,
    address: "Jl. Masjid No. 1",
    region: "Cipondoh, Kota Tangerang",
    latitude: -6.18,
    longitude: 106.67,
    timezone: "Asia/Jakarta",
    approvalThreshold: 1_000_000,
    publicTransparencyEnabled: true,
    planCode: "FREE",
    subscriptionPlan: "FREE",
    subscriptionStatus: "ACTIVE",
    activatedBy: "sa-1",
    syncedAt: "2026-12-18T00:00:00Z",
    createdAt: "2026-12-18T00:00:00Z",
    updatedAt: "2026-12-18T00:00:00Z",
    monthlyTransactions: 0,
    status: "ACTIVE",
    version: 1,
    ...overrides,
  };
}

describe("Blackbox Fase 5 — Rekonsiliasi Bank, Ikrar Rutin, & Feature Gating (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("1. menolak SUPER_ADMIN dan ADMIN_LTMNU (403 Forbidden) saat memanggil /api/reconciliation atau /api/pledges", async () => {
    for (const platformRole of ["SUPER_ADMIN", "ADMIN_LTMNU"] as const) {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: `u-${platformRole}`,
        role: platformRole,
        accessToken: "jwt-platform",
      });

      // Act
      const resRecGet = await reconciliationGet(
        new Request("http://localhost/api/reconciliation", { method: "GET" }),
      );
      const resRecPost = await reconciliationPost(
        new Request("http://localhost/api/reconciliation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: "mutasi.csv",
            csvContent: "tanggal,keterangan,nominal\n2026-12-18,Infaq,100000",
          }),
        }),
      );
      const resPledgesGet = await pledgesGet(
        new Request("http://localhost/api/pledges", { method: "GET" }),
      );
      const resPledgesPost = await pledgesPost(
        new Request("http://localhost/api/pledges", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId: VALID_UUID,
            donorName: "Ahmad",
            amount: 100_000,
            frequency: "MONTHLY",
            nextDueDate: "2027-01-01",
          }),
        }),
      );

      // Assert
      expect(resRecGet.status).toBe(403);
      expect(resRecPost.status).toBe(403);
      expect(resPledgesGet.status).toBe(403);
      expect(resPledgesPost.status).toBe(403);
    }
  });

  it("2. mengizinkan TREASURER upload CSV & match ke jurnal POSTED, namun menolak AUDITOR (403 Forbidden)", async () => {
    // Arrange — TREASURER terverifikasi & berlangganan aktif
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u-treasurer",
      tenantId: VALID_UUID,
      tenantSlug: "al-ikhlas",
      role: "TREASURER",
      tenantStatus: "ACTIVE",
      subscriptionStatus: "ACTIVE",
      accessToken: "jwt-treasurer",
    });

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              imported_count: 1,
              skipped_count: 0,
              items: [
                {
                  id: VALID_UUID,
                  tenant_id: VALID_UUID,
                  transaction_date: "2026-12-18",
                  amount: 1_500_000,
                  description: "Infaq Jumat",
                  reference_code: "TRF-001",
                  status: "PENDING",
                },
              ],
            },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              id: VALID_UUID,
              tenant_id: VALID_UUID,
              transaction_date: "2026-12-18",
              amount: 1_500_000,
              description: "Infaq Jumat",
              reference_code: "TRF-001",
              status: "RECONCILED",
              match_confidence: 100,
              matched_journal_id: JOURNAL_UUID,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    // Act — TREASURER upload CSV mutasi & match ke jurnal POSTED
    const uploadRes = await reconciliationPost(
      new Request("http://localhost/api/reconciliation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "idem-upload-bb5",
        },
        body: JSON.stringify({
          fileName: "mutasi-des.csv",
          csvContent:
            "\uFEFFtanggal,keterangan,nominal,referensi\n2026-12-18,Infaq Jumat,1500000,TRF-001",
        }),
      }),
    );
    const matchRes = await reconciliationMatchPost(
      new Request(`http://localhost/api/reconciliation/${VALID_UUID}/match`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": "idem-match-bb5",
        },
        body: JSON.stringify({
          journalId: JOURNAL_UUID,
          markAsReconciled: true,
        }),
      }),
      { params: Promise.resolve({ id: VALID_UUID }) },
    );

    // Assert — Positif
    expect(uploadRes.status).toBe(201);
    expect(matchRes.status).toBe(200);
    const matchBody = (await matchRes.json()) as {
      data?: { status?: string; matchedJournalId?: string };
    };
    expect(matchBody.data?.status).toBe("RECONCILED");
    expect(matchBody.data?.matchedJournalId).toBe(JOURNAL_UUID);

    // Arrange — Negatif: AUDITOR mencoba upload mutasi bank
    vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
      userId: "u-auditor",
      tenantId: VALID_UUID,
      role: "AUDITOR",
      tenantStatus: "ACTIVE",
      subscriptionStatus: "ACTIVE",
      accessToken: "jwt-auditor",
    });

    // Act
    const auditorUploadRes = await reconciliationPost(
      new Request("http://localhost/api/reconciliation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: "mutasi-des.csv",
          csvContent: "tanggal,keterangan,nominal\n2026-12-18,Infaq,100000",
        }),
      }),
    );

    // Assert — Negatif
    expect(auditorUploadRes.status).toBe(403);
  });

  it("3. FeatureGate memblokir Custom Domain pada paket FREE sambil tetap menampilkan subdomain gratis, dan membuka akses pada paket PRO", () => {
    // Arrange & Act — Paket FREE
    const { unmount } = render(
      createElement(CustomDomainCard, {
        mosque: createMosqueFixture({
          planCode: "FREE",
          subscriptionStatus: "ACTIVE",
        }),
        onSaveDomain: vi.fn(),
        onVerifyDomain: vi.fn(),
        onRemoveDomain: vi.fn(),
      }),
    );

    // Assert — Subdomain gratis tetap tampil, form Custom Domain terkunci
    expect(
      screen.getByText("https://al-ikhlas.ltmnukotatangerang.com"),
    ).toBeTruthy();
    expect(screen.getByText("Paket PRO+")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Simpan Custom Domain/i }),
    ).toBeNull();
    unmount();

    // Arrange & Act — Paket PRO aktif
    const { unmount: unmountPro } = render(
      createElement(CustomDomainCard, {
        mosque: createMosqueFixture({
          planCode: "PRO",
          subscriptionStatus: "ACTIVE",
        }),
        onSaveDomain: vi.fn(),
        onVerifyDomain: vi.fn(),
        onRemoveDomain: vi.fn(),
      }),
    );

    // Assert — Subdomain gratis & form Custom Domain keduanya tampil
    expect(
      screen.getByText("https://al-ikhlas.ltmnukotatangerang.com"),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Simpan Custom Domain/i }),
    ).toBeTruthy();
    unmountPro();
  });
});
