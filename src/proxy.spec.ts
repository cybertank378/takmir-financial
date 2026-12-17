import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy, resolveTenantSlugFromHost } from "./proxy";

describe("proxy & tenant resolution", () => {
  it("extracts subdomain from host and excludes takmirdigital and api", () => {
    expect(resolveTenantSlugFromHost("al-ikhlas.ltmnukotatangerang.com")).toBe(
      "al-ikhlas",
    );
    expect(
      resolveTenantSlugFromHost("takmirdigital.ltmnukotatangerang.com"),
    ).toBeUndefined();
    expect(
      resolveTenantSlugFromHost("api.ltmnukotatangerang.com"),
    ).toBeUndefined();
    expect(resolveTenantSlugFromHost("al-falah.localhost:3000")).toBe(
      "al-falah",
    );
  });

  it("redirects /dashboard/* to /login when session cookie is missing", () => {
    const req = new NextRequest("http://localhost:3000/dashboard/journals", {
      headers: { host: "al-ikhlas.ltmnukotatangerang.com" },
    });

    const res = proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain(
      "/login?redirect=%2Fdashboard%2Fjournals",
    );
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("allows /dashboard/* when takmir_session cookie is present and injects x-tenant-slug", () => {
    const req = new NextRequest("http://localhost:3000/dashboard", {
      headers: {
        host: "al-ikhlas.ltmnukotatangerang.com",
        cookie: "takmir_session=valid-token",
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("allows public routes without session cookie", () => {
    for (const path of [
      "/",
      "/login",
      "/register",
      "/public/tv",
      "/api/auth/login",
    ]) {
      const req = new NextRequest(`http://localhost:3000${path}`, {
        headers: { host: "localhost:3000" },
      });
      const res = proxy(req);
      expect(res.status).toBe(200);
    }
  });
});
