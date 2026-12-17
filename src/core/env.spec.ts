import { afterEach, describe, expect, it, vi } from "vitest";

describe("env (Triple-A)", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it("loads default environment variables in test mode", async () => {
    // Arrange
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DATABASE_URL", "");

    // Act
    const { env } = await import("./env");

    // Assert
    expect(env.BACKEND_API_URL).toBe("http://127.0.0.1:2000");
    expect(env.NEXT_PUBLIC_BASE_DOMAIN).toBe("ltmnukotatangerang.com");
    expect(env.TAKMIR_SESSION_COOKIE_NAME).toBe("takmir_session");
    expect(env.DATABASE_URL).toContain("takmir_bff_test");
  });

  it("throws descriptive error when DATABASE_URL is missing outside test mode", async () => {
    // Arrange
    vi.resetModules();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_URL", "");

    // Act & Assert
    await expect(import("./env")).rejects.toThrow(
      /Invalid environment variables: DATABASE_URL/,
    );
  });
});
