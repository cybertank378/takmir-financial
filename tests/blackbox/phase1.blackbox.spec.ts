import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { GetMosqueProfileUseCase } from "@/modules/mosques/application/usecases/GetMosqueProfileUseCase";
import { PaginateMosquesUseCase } from "@/modules/mosques/application/usecases/PaginateMosquesUseCase";
import { UpdateMosqueProfileUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueProfileUseCase";
import { MosqueEntity } from "@/modules/mosques/domain/entities/MosqueEntity";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueSlug } from "@/modules/mosques/domain/value-objects/MosqueSlug";
import { MosqueController } from "@/modules/mosques/infrastructure/http/MosqueController";
import { DeactivateUserUseCase } from "@/modules/users/application/usecases/DeactivateUserUseCase";
import { GetUserByIdUseCase } from "@/modules/users/application/usecases/GetUserByIdUseCase";
import { InviteUserUseCase } from "@/modules/users/application/usecases/InviteUserUseCase";
import { PaginateUsersUseCase } from "@/modules/users/application/usecases/PaginateUsersUseCase";
import { UpdateUserRoleUseCase } from "@/modules/users/application/usecases/UpdateUserRoleUseCase";
import { UserMemberEntity } from "@/modules/users/domain/entities/UserMemberEntity";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserController } from "@/modules/users/infrastructure/http/UserController";
import { LoginView } from "@/sections/auth/organisms/LoginView";
import { RegisterView } from "@/sections/auth/organisms/RegisterView";
import { DashboardRoleRouter as DashboardPage } from "@/sections/dashboard/pages/DashboardRoleRouter";
import * as AuthContextModule from "@/security/AuthContext";
import { canAccess } from "@/security/fieldGuard";
import { Permissions } from "@/security/Permissions";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

const showSuccessToastMock = vi.fn();
const showErrorToastMock = vi.fn();

vi.mock("@/shared-ui/components/Toast", () => ({
  showSuccessToast: (...args: unknown[]) => showSuccessToastMock(...args),
  showErrorToast: (...args: unknown[]) => showErrorToastMock(...args),
}));

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("Fase 1 Blackbox Testing", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    showSuccessToastMock.mockReset();
    showErrorToastMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. End-to-End Form Login & Register Tenant", () => {
    it("mengirim POST /api/auth/login dan mengarahkan ke /dashboard saat kredensial valid", async () => {
      // Arrange
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            message: "Login berhasil",
            data: {
              user: {
                userId: "u1",
                tenantId: "t1",
                tenantSlug: "al-ikhlas",
                role: "OWNER",
                fullName: "H. Ahmad",
                email: "ahmad@masjid.id",
              },
            },
          }),
          { status: 200 },
        ),
      );

      render(createElement(LoginView, { initialTenantIdentity: null }));

      // Act
      fireEvent.change(
        screen.getByPlaceholderText("bendahara@masjid.id atau username"),
        {
          target: { value: "ahmad@masjid.id" },
        },
      );
      fireEvent.change(screen.getByPlaceholderText("Masukkan kata sandi"), {
        target: { value: "password123" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Masuk ke Dashboard" }),
      );

      // Assert
      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith(
          "/api/auth/login",
          expect.objectContaining({ method: "POST" }),
        );
        expect(pushMock).toHaveBeenCalledWith("/dashboard");
        expect(showSuccessToastMock).toHaveBeenCalled();
      });
    });

    it("menampilkan toast error dan tidak redirect saat login gagal (401)", async () => {
      // Arrange
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            message: "Email atau password salah",
            error: { code: "ERR_INVALID_CREDENTIALS" },
          }),
          { status: 401 },
        ),
      );

      render(createElement(LoginView, { initialTenantIdentity: null }));

      // Act
      fireEvent.change(
        screen.getByPlaceholderText("bendahara@masjid.id atau username"),
        {
          target: { value: "ahmad@masjid.id" },
        },
      );
      fireEvent.change(screen.getByPlaceholderText("Masukkan kata sandi"), {
        target: { value: "salah123" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Masuk ke Dashboard" }),
      );

      // Assert
      await waitFor(() => {
        expect(showErrorToastMock).toHaveBeenCalledWith(
          "Email atau password salah",
        );
      });
      expect(pushMock).not.toHaveBeenCalled();
    });

    it("menolak submit register ketika subdomain memiliki spasi/huruf kapital dan tidak memanggil API", async () => {
      // Arrange
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      render(createElement(RegisterView, { initialTenantIdentity: null }));

      // Act
      fireEvent.change(screen.getByPlaceholderText("Masjid Agung Al-Ikhlas"), {
        target: { value: "Masjid Al Ikhlas" },
      });
      fireEvent.change(screen.getByPlaceholderText("masjid-al-ikhlas"), {
        target: { value: "Masjid Tidak Valid!" },
      });
      fireEvent.change(screen.getByPlaceholderText("H. Ahmad Fauzi"), {
        target: { value: "H. Ahmad" },
      });
      fireEvent.change(screen.getByPlaceholderText("ketua@masjid.id"), {
        target: { value: "ketua@masjid.id" },
      });
      fireEvent.change(screen.getByPlaceholderText("Minimal 8 karakter"), {
        target: { value: "password123" },
      });
      fireEvent.click(
        screen.getByRole("button", { name: /Daftar & Buat Portal Masjid/i }),
      );

      // Assert
      expect(
        await screen.findByText(
          "Subdomain hanya boleh huruf kecil, angka, dan tanda hubung (-)",
        ),
      ).toBeTruthy();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(pushMock).not.toHaveBeenCalled();
    });
  });

  describe("2. Pembatasan Akses RBAC (OWNER vs TREASURER / AUDITOR / STAFF)", () => {
    function buildControllers() {
      const mosqueEntity = MosqueEntity.create({
        id: VALID_UUID,
        name: "Masjid Al-Ikhlas",
        slug: MosqueSlug.create("masjid-al-ikhlas").getValue(),
        timezone: "Asia/Jakarta",
        approvalThreshold: 5000000,
        publicTransparencyEnabled: true,
        status: "ACTIVE",
        version: 1,
      });

      const mosqueRepo: IMosqueRepository = {
        getMyMosqueProfile: vi.fn(async () => Result.ok(mosqueEntity)),
        updateMyMosqueProfile: vi.fn(async () => Result.ok(mosqueEntity)),
        getById: vi.fn(async () => Result.ok(mosqueEntity)),
        updateById: vi.fn(async () => Result.ok(mosqueEntity)),
        paginate: vi.fn(async () =>
          Result.ok({
            items: [mosqueEntity],
            pagination: createPaginationMeta(1, 20, 1),
          }),
        ),
      };

      const memberEntity = UserMemberEntity.create({
        id: VALID_UUID,
        userId: "u-member",
        fullName: "Ustadz Hasan",
        email: "hasan@masjid.id",
        role: "TREASURER",
        isActive: true,
        joinedAt: new Date("2026-01-01T00:00:00Z"),
      });

      const userRepo: IUserRepository = {
        paginate: vi.fn(async () =>
          Result.ok({
            items: [memberEntity],
            pagination: createPaginationMeta(1, 20, 1),
          }),
        ),
        getById: vi.fn(async () => Result.ok(memberEntity)),
        invite: vi.fn(async () => Result.ok(memberEntity)),
        updateRole: vi.fn(async () => Result.ok(memberEntity)),
        deactivate: vi.fn(async () => Result.ok(undefined)),
      };

      return {
        mosqueController: new MosqueController({
          getMosqueProfileUseCase: new GetMosqueProfileUseCase(mosqueRepo),
          updateMosqueProfileUseCase: new UpdateMosqueProfileUseCase(
            mosqueRepo,
          ),
          paginateMosquesUseCase: new PaginateMosquesUseCase(mosqueRepo),
        }),
        userController: new UserController({
          paginateUsersUseCase: new PaginateUsersUseCase(userRepo),
          getUserByIdUseCase: new GetUserByIdUseCase(userRepo),
          inviteUserUseCase: new InviteUserUseCase(userRepo),
          updateUserRoleUseCase: new UpdateUserRoleUseCase(userRepo),
          deactivateUserUseCase: new DeactivateUserUseCase(userRepo),
        }),
      };
    }

    it("mengizinkan OWNER mengubah approvalThreshold dan mengelola pengurus (200/201)", async () => {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: "owner-1",
        tenantId: VALID_UUID,
        role: "OWNER",
        accessToken: "jwt-owner",
      });
      const { mosqueController, userController } = buildControllers();

      // Act
      const thresholdRes = await mosqueController.updateMyProfile(
        new Request("http://localhost/api/mosques", {
          method: "PATCH",
          body: JSON.stringify({ approvalThreshold: 7500000 }),
        }),
      );
      const inviteRes = await userController.invite(
        new Request("http://localhost/api/users", {
          method: "POST",
          body: JSON.stringify({
            fullName: "Hasan",
            email: "hasan@masjid.id",
            role: "TREASURER",
          }),
        }),
      );
      const roleRes = await userController.updateRole(
        new Request(`http://localhost/api/users/${VALID_UUID}`, {
          method: "PATCH",
          body: JSON.stringify({ role: "AUDITOR" }),
        }),
        { id: VALID_UUID },
      );

      // Assert
      expect(thresholdRes.status).toBe(200);
      expect(inviteRes.status).toBe(201);
      expect(roleRes.status).toBe(200);
      expect(canAccess("OWNER", Permissions.USERS_MANAGE)).toBe(true);
    });

    it("menolak TREASURER, AUDITOR, dan STAFF dengan 403 Forbidden dan menyembunyikan akses mutasi UI", async () => {
      const { mosqueController, userController } = buildControllers();

      for (const role of ["TREASURER", "AUDITOR", "STAFF"] as const) {
        // Arrange
        vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
          userId: `user-${role}`,
          tenantId: VALID_UUID,
          role,
          accessToken: `jwt-${role}`,
        });

        // Act
        const thresholdRes = await mosqueController.updateMyProfile(
          new Request("http://localhost/api/mosques", {
            method: "PATCH",
            body: JSON.stringify({ approvalThreshold: 7500000 }),
          }),
        );
        const inviteRes = await userController.invite(
          new Request("http://localhost/api/users", {
            method: "POST",
            body: JSON.stringify({
              fullName: "Hasan",
              email: "hasan@masjid.id",
              role: "STAFF",
            }),
          }),
        );
        const roleRes = await userController.updateRole(
          new Request(`http://localhost/api/users/${VALID_UUID}`, {
            method: "PATCH",
            body: JSON.stringify({ role: "AUDITOR" }),
          }),
          { id: VALID_UUID },
        );

        // Assert
        expect(thresholdRes.status).toBe(403);
        expect(inviteRes.status).toBe(403);
        expect(roleRes.status).toBe(403);
        expect(canAccess(role, Permissions.USERS_MANAGE)).toBe(false);
      }
    });
  });

  describe("3. Tampilan Dashboard Per Role (src/app/(protected)/dashboard/page.tsx)", () => {
    it("merender SuperAdminDashboard untuk sesi SUPER_ADMIN", async () => {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: "sa-1",
        role: "SUPER_ADMIN",
        accessToken: "jwt-sa",
      });

      // Act
      const element = await DashboardPage();
      render(element);

      // Assert
      expect(screen.getByText("Total Masjid Aktif")).toBeTruthy();
      expect(screen.getByText("Kesehatan Layanan Microservices")).toBeTruthy();
      expect(screen.getByRole("button", { name: /Unduh CSV/i })).toBeTruthy();
    });

    it("merender KetuaDkmDashboard dengan daftar PENDING_APPROVAL untuk sesi OWNER", async () => {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: "owner-1",
        tenantId: VALID_UUID,
        role: "OWNER",
        accessToken: "jwt-owner",
      });

      // Act
      const element = await DashboardPage();
      render(element);

      // Assert
      expect(screen.getByText("Pengeluaran Menunggu Persetujuan")).toBeTruthy();
      expect(screen.getAllByText("PENDING_APPROVAL").length).toBeGreaterThan(0);
    });

    it("merender BendaharaDashboard dengan tombol cepat transaksi untuk sesi TREASURER", async () => {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: "tr-1",
        tenantId: VALID_UUID,
        role: "TREASURER",
        accessToken: "jwt-tr",
      });

      // Act
      const element = await DashboardPage();
      render(element);

      // Assert
      expect(
        screen.getByRole("button", { name: /\+ Pemasukan/i }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: /- Pengeluaran/i }),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: /⇄ Pindah Buku/i }),
      ).toBeTruthy();
    });

    it("merender PengawasDashboard (read-only tanpa tombol mutasi) untuk sesi AUDITOR", async () => {
      // Arrange
      vi.spyOn(AuthContextModule, "getAuthContext").mockResolvedValue({
        userId: "aud-1",
        tenantId: VALID_UUID,
        role: "AUDITOR",
        accessToken: "jwt-aud",
      });

      // Act
      const element = await DashboardPage();
      render(element);

      // Assert
      expect(screen.getByText("Mode baca-saja (Read-Only)")).toBeTruthy();
      expect(
        screen.queryByRole("button", { name: /\+ Pemasukan/i }),
      ).toBeNull();
      expect(
        screen.queryByRole("button", { name: /- Pengeluaran/i }),
      ).toBeNull();
    });
  });
});
