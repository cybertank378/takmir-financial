import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Avatar from "@/shared-ui/components/Avatar";
import AppTopbar from "@/shared-ui/layout/AppTopbar";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const logoutMock = vi.fn();
let currentPathname = "/dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
  usePathname: () => currentPathname,
}));

vi.mock("@/modules/auth/presentation/hooks/useAuthApi", () => ({
  useAuthApi: () => ({
    logout: logoutMock,
    isLoading: false,
    error: null,
  }),
}));

describe("AppTopbar & Avatar Emerald Dropdown Popover (Triple-A)", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    logoutMock.mockReset();
    logoutMock.mockResolvedValue({ loggedOut: true });
    currentPathname = "/dashboard";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("merender Avatar fallback inisial dengan warna Emerald bg-[#059669]", () => {
    // Arrange & Act
    const { container } = render(<Avatar name="Ahmad Fauzi" />);

    // Assert
    const avatarEl = container.firstChild as HTMLElement;
    expect(avatarEl.className).toContain("bg-[#059669]");
    expect(screen.getByText("AF")).toBeTruthy();
  });

  it("merender SearchField, tombol Lonceng Notifikasi, dan tombol Avatar Ring tanpa tombol Keluar di luar dropdown (SUPER_ADMIN)", () => {
    // Arrange & Act
    const superAdminRole = "SUPER_ADMIN";
    render(
      <AppTopbar
        role={superAdminRole}
        username="Super Admin LTMNU"
        email="superadmin@ltmnutangerang.or.id"
        notificationCount={2}
      />,
    );

    // Assert — SearchField platform, Bell, Avatar ring, tanpa tombol Keluar di luar
    expect(
      screen.getByPlaceholderText("Cari data masjid atau takmir..."),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Notifikasi sistem" }),
    ).toBeTruthy();
    const avatarBtn = screen.getByRole("button", {
      name: /Buka menu akun Super Admin LTMNU/i,
    });
    expect(avatarBtn.className).toContain("ring-[#059669]");
    expect(screen.queryByRole("menuitem", { name: "Keluar" })).toBeNull();

    // Act — Buka dropdown Avatar
    fireEvent.click(avatarBtn);

    // Assert — Header profil, dot online, menu dasar, tombol Keluar, TANPA Profil Masjid
    expect(screen.getByLabelText("Status online")).toBeTruthy();
    expect(screen.getByText("Super Admin LTMNU")).toBeTruthy();
    expect(screen.getByText("superadmin@ltmnutangerang.or.id")).toBeTruthy();
    expect(screen.getByText("Super Admin")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Dashboard" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Profil Akun" })).toBeTruthy();
    expect(
      screen.getByRole("menuitem", { name: "Bantuan & Panduan" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("menuitem", { name: "Profil Masjid" }),
    ).toBeNull();
    expect(screen.getByRole("menuitem", { name: "Keluar" })).toBeTruthy();
  });

  it("menampilkan strip masjid dan menu Profil Masjid khusus OWNER, lalu menutup via Escape & klik luar", () => {
    // Arrange
    const ownerRole = "OWNER";
    render(
      <AppTopbar
        role={ownerRole}
        username="H. Ahmad"
        email="ketua@alikhlas.id"
        tenantName="Masjid Al-Ikhlas"
        tenantSlug="al-ikhlas"
      />,
    );

    // Assert — Placeholder tenant
    expect(
      screen.getByPlaceholderText("Cari transaksi, dana, atau akun..."),
    ).toBeTruthy();

    // Act — Buka dropdown
    const avatarBtn = screen.getByRole("button", {
      name: /Buka menu akun H\. Ahmad/i,
    });
    fireEvent.click(avatarBtn);

    // Assert — Menu Profil Masjid tampil untuk OWNER
    expect(
      screen.getByRole("menuitem", { name: "Profil Masjid" }),
    ).toBeTruthy();
    expect(screen.getAllByText(/al-ikhlas\./i).length).toBeGreaterThan(0);

    // Act — Tutup via Escape
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("menu", { name: "Menu akun pengguna" }),
    ).toBeNull();

    // Act — Buka lagi lalu tutup via mousedown di luar
    fireEvent.click(avatarBtn);
    expect(
      screen.getByRole("menu", { name: "Menu akun pengguna" }),
    ).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(
      screen.queryByRole("menu", { name: "Menu akun pengguna" }),
    ).toBeNull();
  });

  it("memanggil logout() dan mengarahkan ke /login saat tombol Keluar diklik", async () => {
    // Arrange
    const treasurerRole = "TREASURER";
    render(
      <AppTopbar
        role={treasurerRole}
        username="Bendahara DKM"
        email="bendahara@alikhlas.id"
      />,
    );

    // Act
    fireEvent.click(
      screen.getByRole("button", { name: /Buka menu akun Bendahara DKM/i }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Keluar" }));

    // Assert
    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1);
      expect(pushMock).toHaveBeenCalledWith("/login");
      expect(refreshMock).toHaveBeenCalledTimes(1);
    });
  });
});
