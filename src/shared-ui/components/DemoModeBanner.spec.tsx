// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoModeBanner } from "@/shared-ui/components/DemoModeBanner";

const pushMock = vi.fn();
const replaceMock = vi.fn();
const refreshMock = vi.fn();
const loginWithDemoPersonaMock = vi.fn();
const logoutMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    refresh: refreshMock,
  }),
}));

vi.mock("@/modules/auth/presentation/hooks/useAuthApi", () => ({
  useAuthApi: () => ({
    loginWithDemoPersona: loginWithDemoPersonaMock,
    logout: logoutMock,
  }),
}));

vi.mock("@/shared/lib/pwa/useNetworkStatus", () => ({
  useNetworkStatus: () => ({
    isOnline: true,
  }),
}));

vi.mock("@/shared-ui/components/Toast", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
}));

describe("DemoModeBanner (Triple-A)", () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    refreshMock.mockReset();
    loginWithDemoPersonaMock.mockReset();
    logoutMock.mockReset();
    loginWithDemoPersonaMock.mockResolvedValue({
      user: { role: "OWNER", isDemo: true },
    });
    logoutMock.mockResolvedValue({ loggedOut: true });
  });

  afterEach(() => {
    cleanup();
  });

  it("tidak merender banner jika sesi bukan mode demo (isDemo=false)", () => {
    // Arrange & Act
    const ownerRole = "OWNER";
    const { container } = render(
      <DemoModeBanner isDemo={false} accountName="Admin" role={ownerRole} />,
    );

    // Assert
    expect(container.firstChild).toBeNull();
  });

  it("menampilkan banner mode demo, membuka modal switcher, dan mengganti peran dalam 1 klik", async () => {
    // Arrange
    const treasurerRole = "TREASURER";
    render(
      <DemoModeBanner
        isDemo
        accountName="Ust. Rahmat Hidayat"
        role={treasurerRole}
      />,
    );

    // Assert banner visible
    expect(screen.getByText(/Mode Demo Aktif:/i)).toBeTruthy();
    expect(screen.getByText("Ust. Rahmat Hidayat")).toBeTruthy();
    expect(screen.getByText("(Bendahara)")).toBeTruthy();

    // Act: open modal and click Ketua DKM
    fireEvent.click(screen.getByRole("button", { name: "Ganti Peran Demo" }));
    expect(screen.getByText("Ganti Peran Demo Instan")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ketua DKM" }));

    // Assert switch executed
    await waitFor(() => {
      expect(loginWithDemoPersonaMock).toHaveBeenCalledWith("OWNER");
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  it("memanggil logout dan mengarahkan ke /login saat tombol Keluar Demo diklik", async () => {
    // Arrange
    const superAdminRole = "SUPER_ADMIN";
    render(
      <DemoModeBanner
        isDemo
        accountName="Demo Super Admin"
        role={superAdminRole}
      />,
    );

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Keluar Demo" }));

    // Assert
    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1);
      expect(replaceMock).toHaveBeenCalledWith("/login");
      expect(refreshMock).toHaveBeenCalled();
    });
  });
});
