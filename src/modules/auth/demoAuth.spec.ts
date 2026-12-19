import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { DemoLoginUseCase } from "@/modules/auth/application/usecases/DemoLoginUseCase";
import { GetDemoPersonasUseCase } from "@/modules/auth/application/usecases/GetDemoPersonasUseCase";
import { DEFAULT_DEMO_PERSONAS } from "@/modules/auth/domain/constants/demoPersonas";
import {
  DEMO_PERSONA_KEYS,
  type DemoPersonaKey,
} from "@/modules/auth/domain/dto/AuthRequestDTO";
import { AuthSession } from "@/modules/auth/domain/entities/AuthSession";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";
import { AuthController } from "@/modules/auth/infrastructure/http/AuthController";
import { demoLoginSchema } from "@/modules/auth/infrastructure/validators/auth.validator";
import {
  parseSessionCookie,
  TAKMIR_CTX_COOKIE_NAME,
} from "@/security/AuthContext";

function createStubAuthRepo(
  overrides: Partial<IAuthRepository> = {},
): IAuthRepository {
  return {
    login: vi.fn(),
    registerTenant: vi.fn(),
    refreshToken: vi.fn(),
    logout: vi.fn(),
    verifyEmail: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    getDemoPersonas: vi.fn(async () => Result.ok([...DEFAULT_DEMO_PERSONAS])),
    demoLogin: vi.fn(async ({ persona }) => {
      const isPlatform = persona === "SUPER_ADMIN" || persona === "ADMIN_LTMNU";
      return Result.ok(
        AuthSession.create({
          id: `demo-user-${persona.toLowerCase()}`,
          userId: `demo-user-${persona.toLowerCase()}`,
          tenantId: isPlatform ? "" : "tenant-al-ikhlas-001",
          tenantSlug: isPlatform ? "" : "masjid-agung-al-ikhlas",
          role: persona,
          platformRole: persona,
          isPlatformRole: isPlatform,
          isDemo: true,
          mosqueName: isPlatform ? null : "Masjid Agung Al-Ikhlas",
          tenantStatus: isPlatform ? null : "ACTIVE",
          planCode: isPlatform ? null : "PRO",
          subscriptionStatus: isPlatform ? null : "ACTIVE",
          fullName: `Demo ${persona}`,
          email: `${persona.toLowerCase()}@demo.takmiramanah.id`,
          accessToken: `demo_v1.token_${persona.toLowerCase()}`,
        }),
      );
    }),
    ...overrides,
  };
}

function createController(repo: IAuthRepository): AuthController {
  return new AuthController({
    loginUseCase: { execute: vi.fn() } as never,
    registerTenantUseCase: { execute: vi.fn() } as never,
    refreshTokenUseCase: { execute: vi.fn() } as never,
    logoutUseCase: { execute: vi.fn() } as never,
    verifyEmailUseCase: { execute: vi.fn() } as never,
    forgotPasswordUseCase: { execute: vi.fn() } as never,
    resetPasswordUseCase: { execute: vi.fn() } as never,
    getDemoPersonasUseCase: new GetDemoPersonasUseCase(repo),
    demoLoginUseCase: new DemoLoginUseCase(repo),
  });
}

describe("Demo Auth — Validator, UseCases, & AuthController (Triple-A)", () => {
  const originalFlag = process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED = "true";
  });

  afterEach(() => {
    if (originalFlag === undefined) {
      delete process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED = originalFlag;
    }
    vi.restoreAllMocks();
  });

  describe("demoLoginSchema", () => {
    it("menerima seluruh 6 persona demo yang valid", () => {
      // Arrange & Act & Assert
      for (const persona of DEMO_PERSONA_KEYS) {
        const parsed = demoLoginSchema.safeParse({ persona });
        expect(parsed.success).toBe(true);
      }
    });

    it("menolak persona demo yang tidak valid", () => {
      // Arrange
      const invalidPayload = { persona: "HACKER_ADMIN" };

      // Act
      const parsed = demoLoginSchema.safeParse(invalidPayload);

      // Assert
      expect(parsed.success).toBe(false);
    });
  });

  describe("DemoLoginUseCase & GetDemoPersonasUseCase", () => {
    it("mengembalikan 6 persona demo melalui GetDemoPersonasUseCase", async () => {
      // Arrange
      const repo = createStubAuthRepo();
      const useCase = new GetDemoPersonasUseCase(repo);

      // Act
      const result = await useCase.execute();

      // Assert
      expect(result.isSuccess).toBe(true);
      expect(result.getValue()).toHaveLength(6);
    });

    it("mengembalikan AuthSession dengan isDemo=true dari DemoLoginUseCase", async () => {
      // Arrange
      const repo = createStubAuthRepo();
      const useCase = new DemoLoginUseCase(repo);

      // Act
      const result = await useCase.execute({ persona: "TREASURER" });

      // Assert
      expect(result.isSuccess).toBe(true);
      const session = result.getValue();
      expect(session.isDemo).toBe(true);
      expect(session.role).toBe("TREASURER");
      expect(session.accessToken).toBe("demo_v1.token_treasurer");
    });

    it("meneruskan kegagalan repository pada DemoLoginUseCase", async () => {
      // Arrange
      const repo = createStubAuthRepo({
        demoLogin: vi.fn(async () =>
          Result.fail(
            new AppError("Backend demo tidak tersedia", {
              code: "ERR_BAD_GATEWAY",
              statusCode: 502,
            }),
          ),
        ),
      });
      const useCase = new DemoLoginUseCase(repo);

      // Act
      const result = await useCase.execute({ persona: "OWNER" });

      // Assert
      expect(result.isFailure).toBe(true);
      expect(result.getError().statusCode).toBe(502);
    });
  });

  describe("AuthController.demoPersonas & AuthController.demoLogin", () => {
    it("mengembalikan 404 saat NEXT_PUBLIC_DEMO_MODE_ENABLED='false'", async () => {
      // Arrange
      process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED = "false";
      const controller = createController(createStubAuthRepo());
      const req = new Request("http://localhost:3000/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona: "OWNER" }),
      });

      // Act
      const personasRes = await controller.demoPersonas();
      const loginRes = await controller.demoLogin(req);

      // Assert
      expect(personasRes.status).toBe(404);
      expect(loginRes.status).toBe(404);
    });

    it("mengembalikan 400 untuk persona tidak valid saat mode demo aktif", async () => {
      // Arrange
      const controller = createController(createStubAuthRepo());
      const req = new Request("http://localhost:3000/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona: "UNKNOWN_ROLE" }),
      });

      // Act
      const res = await controller.demoLogin(req);

      // Assert
      expect(res.status).toBe(400);
    });

    it.each<DemoPersonaKey>(
      DEMO_PERSONA_KEYS,
    )("sukses 200 untuk persona %s dan memasang cookie takmir_session (demo_v1.*) + takmir_ctx (isDemo: true)", async (persona) => {
      // Arrange
      const controller = createController(createStubAuthRepo());
      const req = new Request("http://localhost:3000/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona }),
      });

      // Act
      const res = await controller.demoLogin(req);
      const body = (await res.json()) as {
        success: boolean;
        data: { user: { role: string; isDemo: boolean } };
      };
      const setCookies = res.headers.getSetCookie();
      const sessionCookie = setCookies.find((c) =>
        c.startsWith("takmir_session="),
      );
      const ctxCookie = setCookies.find((c) =>
        c.startsWith(`${TAKMIR_CTX_COOKIE_NAME}=`),
      );

      // Assert
      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.user.role).toBe(persona);
      expect(body.data.user.isDemo).toBe(true);
      expect(sessionCookie).toBeDefined();
      expect(ctxCookie).toBeDefined();

      const rawSessionValue = decodeURIComponent(
        (sessionCookie ?? "").split(";")[0]?.split("=")[1] ?? "",
      );
      const rawCtxValue = decodeURIComponent(
        (ctxCookie ?? "").split(";")[0]?.split("=")[1] ?? "",
      );
      expect(rawSessionValue.startsWith("demo_v1.")).toBe(true);

      const restored = parseSessionCookie(rawSessionValue, rawCtxValue);
      expect(restored).not.toBeNull();
      expect(restored?.isDemo).toBe(true);
      expect(restored?.role).toBe(persona);
    });
  });
});
