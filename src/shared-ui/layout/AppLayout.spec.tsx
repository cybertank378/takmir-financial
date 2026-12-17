// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppLayout from "@/shared-ui/layout/AppLayout";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const logoutMock = vi.fn().mockResolvedValue({ ok: true, data: {} });

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/facilities",
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

vi.mock("@/modules/auth/presentation/hooks/useAuthApi", () => ({
  useAuthApi: () => ({
    logout: logoutMock,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AppLayout (AppSidebar + AppTopbar)", () => {
  it("renders mosque navigation links for PENGURUS_MASJID and dynamic topbar title", () => {
    const layoutProps = {
      role: "PENGURUS_MASJID" as const,
      hasMosque: true,
      user: { id: "u-1", name: "Ahmad Fauzi", email: "ahmad@masjid.or.id" },
    };
    render(
      <AppLayout {...layoutProps}>
        <div>Konten Utama</div>
      </AppLayout>,
    );

    expect(screen.getByText("Data Fasilitas & Pengajuan LTMNU")).toBeTruthy();
    expect(screen.getByText("Profil Masjid")).toBeTruthy();
    expect(screen.getByText("Data Takmir")).toBeTruthy();
    expect(screen.getByText("Data Fasilitas")).toBeTruthy();
    expect(screen.getByText("Data Kegiatan")).toBeTruthy();
    expect(screen.queryByText("Manajemen Akun")).toBeNull();
    expect(screen.getByText("Konten Utama")).toBeTruthy();
  });

  it("renders Super Admin authority links and toggles sidebar collapse", () => {
    const layoutProps = {
      role: "SUPER_ADMIN" as const,
      hasMosque: false,
      user: { id: "u-2", name: "Super Admin", email: "super@ltmnu.or.id" },
    };
    render(
      <AppLayout {...layoutProps}>
        <div>Panel Admin</div>
      </AppLayout>,
    );

    expect(screen.getByText("Persetujuan Verifikasi")).toBeTruthy();
    expect(screen.getByText("Kelola Pengguna")).toBeTruthy();

    const collapseBtn = screen.getByRole("button", { name: "Ringkas Sidebar" });
    fireEvent.click(collapseBtn);
    expect(
      screen.getByRole("button", { name: "Perluas Sidebar" }),
    ).toBeTruthy();
  });
});
