import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPaginationQuery } from "./buildPaginationQuery";
import { APP_ROUTES } from "./Constants";
import { CONSTANTS_API } from "./constants/api";
import { APP_NAME } from "./constants/app";
import {
  formatJakartaDate,
  formatJakartaDateTime,
  nowJakarta,
  toJakartaDateString,
} from "./DateUtils";
import { getIpAddress } from "./network/getIpAddress";
import { AppToastProvider } from "./providers/AppToastProvider";
import {
  getRequestContext,
  getRequestId,
  getTenantContext,
  runWithContext,
} from "./requestContext";
import { serverLog } from "./serverLog";
import { cn, formatRupiah, isNonEmptyString } from "./utils";

describe("Libs Utilities (Triple-A)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("manages requestContext via AsyncLocalStorage", () => {
    // Arrange
    expect(getRequestContext()).toBeUndefined();
    expect(getRequestId()).toBeUndefined();
    expect(getTenantContext()).toEqual({
      tenantSlug: undefined,
      tenantId: undefined,
    });

    // Act & Assert
    runWithContext(
      {
        requestId: "req-1",
        tenantSlug: "al-ikhlas",
        tenantId: "t-1",
        userId: "u-1",
      },
      () => {
        expect(getRequestId()).toBe("req-1");
        expect(getTenantContext()).toEqual({
          tenantSlug: "al-ikhlas",
          tenantId: "t-1",
        });
      },
    );
  });

  it("logs structured JSON via serverLog across all levels", () => {
    // Arrange
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    // Act
    runWithContext(
      { requestId: "r-log", tenantSlug: "s1", tenantId: "t1", userId: "u1" },
      () => {
        serverLog.debug("debug msg", { step: 1 });
        serverLog.info("info msg");
        serverLog.warn("warn msg");
        serverLog.error("error msg", { code: "E1" });
      },
    );

    vi.stubEnv("NODE_ENV", "production");
    serverLog.debug("suppressed in prod");

    // Assert
    expect(infoSpy).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it("formats dates in Asia/Jakarta timezone", () => {
    // Arrange
    const iso = "2026-12-17T18:30:00.000Z"; // 2026-12-18 01:30 WIB

    // Act & Assert
    expect(formatJakartaDate(iso)).toContain("2026");
    expect(formatJakartaDateTime(new Date(iso))).toContain("01");
    expect(toJakartaDateString(iso)).toBe("2026-12-18");
    expect(nowJakarta()).toBeInstanceOf(Date);
  });

  it("builds pagination query params and skips empty extra params", () => {
    // Arrange & Act
    const params = buildPaginationQuery(
      { page: 2, limit: 15, sortBy: "name", sortOrder: "asc", search: "kas" },
      { status: "POSTED", empty: "", skipNull: null, skipUndef: undefined },
    );

    // Assert
    expect(params.toString()).toBe(
      "page=2&limit=15&sortBy=name&sortOrder=asc&search=kas&status=POSTED",
    );
    expect(buildPaginationQuery({}).toString()).toBe("");
  });

  it("formats Rupiah, joins classnames, checks non-empty strings, and exposes constants", () => {
    // Arrange & Act & Assert
    expect(formatRupiah(1500000)).toBe("Rp 1.500.000");
    expect(formatRupiah(-50000)).toBe("-Rp 50.000");
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
    expect(isNonEmptyString("ok")).toBe(true);
    expect(isNonEmptyString("   ")).toBe(false);
    expect(isNonEmptyString(123)).toBe(false);

    expect(APP_NAME).toBe("TakmirAmanah");
    expect(APP_ROUTES.DASHBOARD).toBe("/dashboard");
    expect(CONSTANTS_API.LEDGER.JOURNAL_APPROVE("j1")).toBe(
      "/api/v1/ledger/journals/j1/approve",
    );
    expect(CONSTANTS_API.LEDGER.JOURNAL_REVERSE("j1")).toBe(
      "/api/v1/ledger/journals/j1/reverse",
    );
    expect(CONSTANTS_API.TENANTS.BY_ID("t1")).toBe("/api/v1/tenants/t1");
    expect(CONSTANTS_API.TENANTS.MEMBER_BY_ID("m1")).toBe(
      "/api/v1/tenants/members/m1",
    );
    expect(CONSTANTS_API.PUBLIC.TV_SUMMARY("al-ikhlas")).toBe(
      "/api/v1/public/al-ikhlas/tv-summary",
    );
  });

  it("extracts IP address from headers with fallback to unknown", () => {
    // Arrange & Act & Assert
    expect(
      getIpAddress(
        new Request("http://localhost", {
          headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
        }),
      ),
    ).toBe("1.2.3.4");
    expect(getIpAddress(new Headers({ "x-forwarded-for": " , 5.6.7.8" }))).toBe(
      "unknown",
    );
    expect(getIpAddress(new Headers({ "x-real-ip": "9.9.9.9" }))).toBe(
      "9.9.9.9",
    );
    expect(getIpAddress(new Headers({ "cf-connecting-ip": "8.8.8.8" }))).toBe(
      "8.8.8.8",
    );
    expect(getIpAddress(new Headers())).toBe("unknown");
  });

  it("renders AppToastProvider and exercises prisma singleton & PrismaTransaction", async () => {
    // Arrange
    render(
      createElement(
        AppToastProvider,
        null,
        createElement("div", null, "Toast Child"),
      ),
    );
    expect(screen.getByText("Toast Child")).toBeTruthy();

    // Act: exercise prisma & PrismaTransaction with mocked $transaction
    const { prisma } = await import("./prisma");
    const { PrismaTransaction } = await import("./PrismaTransaction");
    const txMock = vi
      .spyOn(prisma, "$transaction")
      .mockImplementation(async (cb: unknown) =>
        (cb as (tx: unknown) => Promise<unknown>)({ mockTx: true }),
      );

    const prismaTx = new PrismaTransaction();
    const txResult = await prismaTx.run(async (tx) => tx);

    // Assert
    expect(txMock).toHaveBeenCalledTimes(1);
    expect(txResult).toEqual({ mockTx: true });

    // Production prisma client branch
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://postgres:postgres@localhost:5432/prod_test",
    );
    const prodMod = await import("./prisma");
    expect(prodMod.prisma).toBeDefined();
  });
});
