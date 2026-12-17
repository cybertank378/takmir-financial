import { fireEvent, render, screen } from "@testing-library/react";
import { NextRequest } from "next/server";
import { createElement, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import CurrencyField from "@/shared-ui/components/CurrencyField";

describe("Fase 0 Blackbox Testing", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  describe("1. Resolusi Subdomain Tenant (src/proxy.ts)", () => {
    it("mengekstrak subdomain masjid valid ke header downstream x-tenant-slug", () => {
      // Arrange
      const req = new NextRequest(
        "https://al-ikhlas.ltmnukotatangerang.com/login",
        {
          headers: { host: "al-ikhlas.ltmnukotatangerang.com" },
        },
      );

      // Act
      const res = proxy(req);

      // Assert
      expect(res.status).toBe(200);
      expect(res.headers.get("x-middleware-request-x-tenant-slug")).toBe(
        "al-ikhlas",
      );
    });

    it("mengecualikan subdomain takmirdigital dan api dari resolusi tenant", () => {
      // Arrange
      const takmirReq = new NextRequest(
        "https://takmirdigital.ltmnukotatangerang.com/login",
        { headers: { host: "takmirdigital.ltmnukotatangerang.com" } },
      );
      const apiReq = new NextRequest(
        "https://api.ltmnukotatangerang.com/login",
        {
          headers: { host: "api.ltmnukotatangerang.com" },
        },
      );

      // Act
      const takmirRes = proxy(takmirReq);
      const apiRes = proxy(apiReq);

      // Assert
      expect(
        takmirRes.headers.get("x-middleware-request-x-tenant-slug"),
      ).toBeNull();
      expect(
        apiRes.headers.get("x-middleware-request-x-tenant-slug"),
      ).toBeNull();
    });

    it("menggunakan fallback NEXT_PUBLIC_DEV_TENANT_SLUG untuk host localhost:3000", async () => {
      // Arrange
      vi.resetModules();
      vi.stubEnv("NEXT_PUBLIC_DEV_TENANT_SLUG", "masjid-agung-tangerang");
      const { proxy: proxyWithDevEnv } = await import("@/proxy");
      const req = new NextRequest("http://localhost:3000/login", {
        headers: { host: "localhost:3000" },
      });

      // Act
      const res = proxyWithDevEnv(req);

      // Assert
      expect(res.status).toBe(200);
      expect(res.headers.get("x-middleware-request-x-tenant-slug")).toBe(
        "masjid-agung-tangerang",
      );
    });
  });

  describe("2. Proteksi Route /dashboard/* (src/proxy.ts)", () => {
    it("mengalihkan (307) /dashboard dan /dashboard/journals ke /login tanpa cookie takmir_session", () => {
      // Arrange
      const dashReq = new NextRequest("http://localhost:3000/dashboard", {
        headers: { host: "localhost:3000" },
      });
      const journalsReq = new NextRequest(
        "http://localhost:3000/dashboard/journals",
        { headers: { host: "localhost:3000" } },
      );

      // Act
      const dashRes = proxy(dashReq);
      const journalsRes = proxy(journalsReq);

      // Assert
      expect(dashRes.status).toBe(307);
      expect(dashRes.headers.get("location")).toContain("/login");
      expect(journalsRes.status).toBe(307);
      expect(journalsRes.headers.get("location")).toContain(
        "/login?redirect=%2Fdashboard%2Fjournals",
      );
    });

    it("mengizinkan akses publik ke /login, /register, dan /api/public/dashboard tanpa cookie", () => {
      // Arrange
      const publicPaths = ["/login", "/register", "/api/public/dashboard"];

      for (const path of publicPaths) {
        const req = new NextRequest(`http://localhost:3000${path}`, {
          headers: { host: "localhost:3000" },
        });

        // Act
        const res = proxy(req);

        // Assert
        expect(res.status).toBe(200);
      }
    });
  });

  describe("3. Validasi Input CurrencyField (src/shared-ui/components/CurrencyField.tsx)", () => {
    it("memformat integer 1500000 menjadi Rp 1.500.000 dengan tabular-nums dan menolak desimal/negatif/non-angka", () => {
      // Arrange
      const emittedValues: Array<number | null> = [];

      function Harness() {
        const [amount, setAmount] = useState<number | null>(null);
        return createElement(CurrencyField, {
          label: "Nominal Transaksi",
          value: amount,
          onChange: (next) => {
            setAmount(next);
            emittedValues.push(next);
          },
        });
      }

      render(createElement(Harness));
      const input = screen.getByLabelText(
        "Nominal Transaksi",
      ) as HTMLInputElement;

      // Act 1: Integer bulat valid
      fireEvent.change(input, { target: { value: "1500000" } });

      // Assert 1
      expect(input.value).toBe("Rp 1.500.000");
      expect(input.className).toContain("tabular-nums");
      expect(emittedValues.at(-1)).toBe(1500000);

      // Act 2: Input desimal (1500.75) -> disanitasi menjadi integer 1500
      fireEvent.change(input, { target: { value: "1500.75" } });

      // Assert 2
      expect(emittedValues.at(-1)).toBe(1500);
      expect(Number.isInteger(emittedValues.at(-1))).toBe(true);
      expect(input.value).toBe("Rp 1.500");

      // Act 3: Input negatif (-5000) -> ditolak, nilai tetap 1500
      fireEvent.change(input, { target: { value: "-5000" } });

      // Assert 3
      expect(emittedValues.at(-1)).toBe(1500);
      expect(input.value).toBe("Rp 1.500");

      // Act 4: Karakter non-angka (abc) -> disanitasi menjadi null
      fireEvent.change(input, { target: { value: "abc" } });

      // Assert 4
      expect(emittedValues.at(-1)).toBeNull();
      expect(input.value).toBe("");
    });
  });
});
