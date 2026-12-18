// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserRole } from "@/libs/enums";
import AppLayout from "@/shared-ui/layout/AppLayout";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const logoutMock = vi.fn().mockResolvedValue({ ok: true, data: {} });

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/journals",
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
  it("renders autonomous mosque navigation links for OWNER and dynamic topbar title", () => {
    render(
      <AppLayout
        role={UserRole.KETUA_DKM}
        hasMosque
        tenantName="Masjid Agung Al-Ikhlas"
        tenantSlug="al-ikhlas"
        user={{ id: "u-1", name: "Ahmad Fauzi", email: "ahmad@masjid.or.id" }}
      >
        <div>Konten Utama</div>
      </AppLayout>,
    );

    expect(
      screen.getAllByText("Transaksi & Jurnal").length,
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Dana Masjid")).toBeTruthy();
    expect(screen.getByText("Profil Masjid")).toBeTruthy();
    expect(screen.getByText("Konten Utama")).toBeTruthy();
  });

  it("renders Super Admin platform links without mosque finance menus and toggles sidebar collapse", () => {
    render(
      <AppLayout
        role={UserRole.SUPER_ADMIN}
        hasMosque={false}
        user={{ id: "u-2", name: "Super Admin", email: "super@ltmnu.or.id" }}
      >
        <div>Panel Admin</div>
      </AppLayout>,
    );

    expect(screen.getByText("Dashboard Platform")).toBeTruthy();
    expect(screen.getByText("Manajemen Masjid & Musholla")).toBeTruthy();
    expect(screen.getByText("Langganan & Billing")).toBeTruthy();
    expect(screen.getByText("Monitoring Sistem")).toBeTruthy();
    expect(screen.getByText("Audit Log Global")).toBeTruthy();
    expect(screen.queryByText("Dana Masjid")).toBeNull();

    const collapseBtn = screen.getByLabelText("Ciutkan sidebar");
    fireEvent.click(collapseBtn);
    expect(screen.getByLabelText("Perluas sidebar")).toBeTruthy();
  });
});
